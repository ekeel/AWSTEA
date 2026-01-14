/**
 * Lambda handler for granting access (called by Step Functions)
 */

import { DynamoDBService } from '../shared/dynamodb';
import { IdentityCenterService } from '../shared/identity-center';
import { NotificationService } from '../shared/notifications';
import { CONFIG } from '../shared/config';
import { AccessRequest, RequestStatus, StepFunctionInput } from '../types';

const requestsTable = new DynamoDBService(CONFIG.TABLES.REQUESTS);
const identityCenterService = new IdentityCenterService();
const notificationService = new NotificationService();

export const handler = async (event: StepFunctionInput) => {
  try {
    console.log('Grant Access Event:', JSON.stringify(event));

    const { requestId, request } = event;

    // Get current request state
    const currentRequest = await requestsTable.getItem<AccessRequest>({ id: requestId });
    if (!currentRequest) {
      throw new Error(`Request ${requestId} not found`);
    }

    // Create account assignment in Identity Center
    const assignmentCreated = await identityCenterService.createAccountAssignment({
      permissionSetArn: request.permissionSetArn,
      accountId: request.accountId,
      principalId: request.userId,
      principalType: 'USER',
    });

    if (!assignmentCreated) {
      throw new Error('Failed to create account assignment');
    }

    const now = new Date().toISOString();

    // Update request status to active
    await requestsTable.updateItem(
      { id: requestId },
      {
        status: RequestStatus.ACTIVE,
        startedAt: now,
        updatedAt: now,
      }
    );

    const updatedRequest: AccessRequest = {
      ...currentRequest,
      status: RequestStatus.ACTIVE,
      startedAt: now,
      updatedAt: now,
    };

    // Send notification
    await notificationService.notifyRequestStatusChange(updatedRequest);

    // Calculate end time for next step
    const endTime = new Date(Date.parse(request.requestedStartTime) + request.durationHours * 3600000);

    return {
      requestId,
      request: updatedRequest,
      endTime: endTime.toISOString(),
      success: true,
    };
  } catch (error) {
    console.error('Error granting access:', error);

    // Update request to error status
    await requestsTable.updateItem(
      { id: event.requestId },
      {
        status: RequestStatus.ERROR,
        updatedAt: new Date().toISOString(),
      }
    );

    throw error;
  }
};
