/**
 * Lambda handler for creating access requests
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { DynamoDBService } from '../shared/dynamodb';
import { IdentityCenterService } from '../shared/identity-center';
import { JiraService } from '../shared/jira';
import { NotificationService } from '../shared/notifications';
import { CONFIG, ERRORS, DURATION_LIMITS } from '../shared/config';
import { AccessRequest, RequestStatus, RequestSource, SystemSettings } from '../types';

const requestsTable = new DynamoDBService(CONFIG.TABLES.REQUESTS);
const settingsTable = new DynamoDBService(CONFIG.TABLES.SETTINGS);
const eligibilityTable = new DynamoDBService(CONFIG.TABLES.ELIGIBILITY);
const approvalTable = new DynamoDBService(CONFIG.TABLES.APPROVALS);
const identityCenterService = new IdentityCenterService();
const jiraService = new JiraService();
const notificationService = new NotificationService();

// Request validation schema
const CreateRequestSchema = z.object({
  accountId: z.string().regex(/^\d{12}$/),
  accountName: z.string().min(1),
  permissionSetArn: z.string().startsWith('arn:aws:sso:::permissionSet/'),
  permissionSetName: z.string().min(1),
  requestedStartTime: z.string().datetime(),
  durationHours: z.number().min(DURATION_LIMITS.MIN_HOURS).max(DURATION_LIMITS.MAX_HOURS),
  justification: z.string().min(10),
  ticketNumber: z.string().optional(),
  source: z.nativeEnum(RequestSource),
});

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    console.log('Create Request Event:', JSON.stringify(event));

    // Get user from token/claims
    const userEmail = event.requestContext.authorizer?.claims?.email;
    if (!userEmail) {
      return {
        statusCode: 401,
        body: JSON.stringify({ error: ERRORS.UNAUTHORIZED }),
      };
    }

    // Parse and validate request body
    const body = JSON.parse(event.body || '{}');
    const validatedInput = CreateRequestSchema.parse(body);

    // Get system settings
    const settings = await settingsTable.getItem<SystemSettings>({ id: 'system' });
    if (!settings) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: 'System settings not found' }),
      };
    }

    // Check if request source is enabled
    if (validatedInput.source === RequestSource.WEB_APP && !settings.requestSources.webApp) {
      return {
        statusCode: 403,
        body: JSON.stringify({ error: 'Web app requests are disabled' }),
      };
    }

    if (validatedInput.source === RequestSource.JIRA_ITSM && !settings.requestSources.jiraItsm) {
      return {
        statusCode: 403,
        body: JSON.stringify({ error: 'Jira ITSM requests are disabled' }),
      };
    }

    // Get user from Identity Center
    const user = await identityCenterService.getUser(userEmail);
    if (!user) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: 'User not found in Identity Center' }),
      };
    }

    // Check user eligibility
    const hasEligibility = await checkEligibility(
      user.userId,
      user.groupIds,
      validatedInput.accountId,
      validatedInput.permissionSetArn
    );

    if (!hasEligibility.eligible) {
      return {
        statusCode: 403,
        body: JSON.stringify({ error: ERRORS.NO_ELIGIBILITY }),
      };
    }

    // Check if user has readonly access to the account
    const currentAssignments = await identityCenterService.getUserAccountAssignments(
      user.userId,
      validatedInput.accountId
    );

    if (currentAssignments.length === 0) {
      return {
        statusCode: 403,
        body: JSON.stringify({
          error: 'You must have readonly access to this account to request elevated access',
        }),
      };
    }

    // Validate duration against eligibility policy
    if (validatedInput.durationHours > hasEligibility.maxDurationHours) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: `Duration exceeds maximum allowed: ${hasEligibility.maxDurationHours} hours`,
        }),
      };
    }

    // Check if ticket number is required
    if (settings.requireTicketNumber && !validatedInput.ticketNumber) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Ticket number is required' }),
      };
    }

    // Create Jira ticket if source is Jira or if configured
    let ticketNumber = validatedInput.ticketNumber;
    if (validatedInput.source === RequestSource.JIRA_ITSM && settings.jiraConfig) {
      // Placeholder for Jira ticket creation
      // In production, create Jira ticket here if not provided
    }

    // Create request
    const requestId = uuidv4();
    const now = new Date().toISOString();
    const status = hasEligibility.approvalRequired
      ? RequestStatus.PENDING
      : RequestStatus.SCHEDULED;

    const request: AccessRequest = {
      id: requestId,
      userId: user.userId,
      userEmail: user.email,
      accountId: validatedInput.accountId,
      accountName: validatedInput.accountName,
      permissionSetArn: validatedInput.permissionSetArn,
      permissionSetName: validatedInput.permissionSetName,
      requestedStartTime: validatedInput.requestedStartTime,
      durationHours: validatedInput.durationHours,
      justification: validatedInput.justification,
      ticketNumber,
      source: validatedInput.source,
      status,
      createdAt: now,
      updatedAt: now,
    };

    await requestsTable.putItem(request);

    // Send notifications
    if (hasEligibility.approvalRequired) {
      const approvers = await getApprovers(validatedInput.accountId);
      await notificationService.notifyRequestStatusChange(request, approvers);
    } else {
      await notificationService.notifyRequestStatusChange(request);
    }

    return {
      statusCode: 201,
      body: JSON.stringify({
        message: 'Access request created successfully',
        request,
      }),
    };
  } catch (error) {
    console.error('Error creating request:', error);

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

async function checkEligibility(
  userId: string,
  groupIds: string[],
  accountId: string,
  permissionSetArn: string
): Promise<{ eligible: boolean; maxDurationHours: number; approvalRequired: boolean }> {
  const entityIds = [userId, ...groupIds];
  let maxDuration = 0;
  let approvalRequired = false;
  let eligible = false;

  for (const entityId of entityIds) {
    const policy = await eligibilityTable.getItem({ id: entityId });
    if (!policy) continue;

    const hasAccount = policy.accounts.some((a: any) => a.id === accountId);
    const hasPermissionSet = policy.permissionSets.some((ps: any) => ps.arn === permissionSetArn);

    if (hasAccount && hasPermissionSet) {
      eligible = true;
      maxDuration = Math.max(maxDuration, policy.maxDurationHours || 0);
      approvalRequired = approvalRequired || policy.approvalRequired || false;
    }
  }

  return { eligible, maxDurationHours: maxDuration, approvalRequired };
}

async function getApprovers(accountId: string): Promise<string[]> {
  const approvalPolicy = await approvalTable.getItem({ id: accountId });
  if (!approvalPolicy || !approvalPolicy.approverGroupIds) {
    return [];
  }

  // Get emails of all users in approver groups
  const identityStoreClient = new IdentityCenterService();
  const approverEmails: string[] = [];

  // This is simplified - in production, you'd need to expand groups to users
  // and get their emails
  
  return approverEmails;
}
