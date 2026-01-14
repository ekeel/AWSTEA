/**
 * Lambda handler for approving/rejecting access requests
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SFNClient, StartExecutionCommand } from '@aws-sdk/client-sfn';
import { z } from 'zod';
import { DynamoDBService } from '../shared/dynamodb';
import { NotificationService } from '../shared/notifications';
import { CONFIG, ERRORS } from '../shared/config';
import { AccessRequest, RequestStatus, StepFunctionInput } from '../types';

const requestsTable = new DynamoDBService(CONFIG.TABLES.REQUESTS);
const notificationService = new NotificationService();
const sfnClient = new SFNClient({ region: CONFIG.AWS.REGION });

const ApprovalSchema = z.object({
  requestId: z.string().uuid(),
  action: z.enum(['approve', 'reject']),
  comment: z.string().optional(),
});

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    console.log('Approval Event:', JSON.stringify(event));

    // Get user from token/claims
    const approverEmail = event.requestContext.authorizer?.claims?.email;
    if (!approverEmail) {
      return {
        statusCode: 401,
        body: JSON.stringify({ error: ERRORS.UNAUTHORIZED }),
      };
    }

    // Parse and validate request body
    const body = JSON.parse(event.body || '{}');
    const validatedInput = ApprovalSchema.parse(body);

    // Get the request
    const request = await requestsTable.getItem<AccessRequest>({ id: validatedInput.requestId });
    if (!request) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: ERRORS.NOT_FOUND }),
      };
    }

    // Check if request is in pending status
    if (request.status !== RequestStatus.PENDING) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Request is not in pending status' }),
      };
    }

    // TODO: Verify approver has permission to approve this request
    // Check if approverEmail is in the approver group for this account

    const now = new Date().toISOString();
    const newStatus =
      validatedInput.action === 'approve' ? RequestStatus.APPROVED : RequestStatus.REJECTED;

    // Update request
    await requestsTable.updateItem(
      { id: validatedInput.requestId },
      {
        status: newStatus,
        approverEmail,
        approvedAt: now,
        updatedAt: now,
      }
    );

    const updatedRequest: AccessRequest = {
      ...request,
      status: newStatus,
      approverEmail,
      approvedAt: now,
      updatedAt: now,
    };

    // Send notifications
    await notificationService.notifyRequestStatusChange(updatedRequest);

    // If approved, trigger scheduling workflow
    if (validatedInput.action === 'approve') {
      const sfnInput: StepFunctionInput = {
        requestId: validatedInput.requestId,
        action: 'schedule',
        request: updatedRequest,
      };

      const command = new StartExecutionCommand({
        stateMachineArn: CONFIG.STEP_FUNCTIONS.APPROVAL_ARN,
        input: JSON.stringify(sfnInput),
        name: `schedule-${validatedInput.requestId}-${Date.now()}`,
      });

      await sfnClient.send(command);
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: `Request ${validatedInput.action}d successfully`,
        request: updatedRequest,
      }),
    };
  } catch (error) {
    console.error('Error processing approval:', error);

    if (error instanceof z.ZodError) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: ERRORS.INVALID_REQUEST,
          details: error.errors,
        }),
      };
    }

    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};
