/**
 * Lambda handler for EventBridge scheduler to trigger grant workflow
 */

import { EventBridgeEvent } from 'aws-lambda';
import { SFNClient, StartExecutionCommand } from '@aws-sdk/client-sfn';
import { DynamoDBService } from '../shared/dynamodb';
import { CONFIG } from '../shared/config';
import { AccessRequest, RequestStatus, StepFunctionInput } from '../types';

const requestsTable = new DynamoDBService(CONFIG.TABLES.REQUESTS);
const sfnClient = new SFNClient({ region: CONFIG.AWS.REGION });

export const handler = async (event: EventBridgeEvent<'Scheduled Event', { requestId: string }>) => {
  try {
    console.log('Schedule Trigger Event:', JSON.stringify(event));

    const requestId = event.detail.requestId;

    // Get the request
    const request = await requestsTable.getItem<AccessRequest>({ id: requestId });
    if (!request) {
      console.error(`Request ${requestId} not found`);
      return;
    }

    // Check if request is still in approved/scheduled status
    if (request.status !== RequestStatus.APPROVED && request.status !== RequestStatus.SCHEDULED) {
      console.log(`Request ${requestId} is not in approved/scheduled status, skipping`);
      return;
    }

    // Update request status to scheduled
    await requestsTable.updateItem(
      { id: requestId },
      {
        status: RequestStatus.SCHEDULED,
        updatedAt: new Date().toISOString(),
      }
    );

    // Trigger grant workflow
    const sfnInput: StepFunctionInput = {
      requestId,
      action: 'grant',
      request: {
        ...request,
        status: RequestStatus.SCHEDULED,
      },
    };

    const command = new StartExecutionCommand({
      stateMachineArn: CONFIG.STEP_FUNCTIONS.GRANT_ARN,
      input: JSON.stringify(sfnInput),
      name: `grant-${requestId}-${Date.now()}`,
    });

    await sfnClient.send(command);

    console.log(`Grant workflow triggered for request ${requestId}`);
  } catch (error) {
    console.error('Error triggering grant workflow:', error);
    throw error;
  }
};
