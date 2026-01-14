/**
 * Lambda handler for revoking access (called by Step Functions)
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
    console.log('Revoke Access Event:', JSON.stringify(event));

    const { requestId, request } = event;

    // Get current request state
    const currentRequest = await requestsTable.getItem<AccessRequest>({ id: requestId });
    if (!currentRequest) {
      throw new Error(`Request ${requestId} not found`);
    }

    // Delete account assignment in Identity Center
    const assignmentDeleted = await identityCenterService.deleteAccountAssignment({
      permissionSetArn: request.permissionSetArn,
      accountId: request.accountId,
      principalId: request.userId,
      principalType: 'USER',
    });

    if (!assignmentDeleted) {
      console.warn('Failed to delete account assignment');
    }

    const now = new Date().toISOString();

    // Update request status to expired
    await requestsTable.updateItem(
      { id: requestId },
      {
        status: RequestStatus.EXPIRED,
        endedAt: now,
        updatedAt: now,
      }
    );

    const updatedRequest: AccessRequest = {
      ...currentRequest,
      status: RequestStatus.EXPIRED,
      endedAt: now,
      updatedAt: now,
    };

    // Send notification
    await notificationService.notifyRequestStatusChange(updatedRequest);

    return {
      requestId,
      request: updatedRequest,
      success: true,
    };
  } catch (error) {
    console.error('Error revoking access:', error);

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
