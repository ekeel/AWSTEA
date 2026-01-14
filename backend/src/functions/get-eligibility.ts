/**
 * Lambda handler for getting user's eligible accounts and permission sets
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { OrganizationsClient, ListAccountsCommand } from '@aws-sdk/client-organizations';
import { DynamoDBService } from '../shared/dynamodb';
import { IdentityCenterService } from '../shared/identity-center';
import { CONFIG, ERRORS } from '../shared/config';
import { EligibilityPolicy } from '../types';

const eligibilityTable = new DynamoDBService(CONFIG.TABLES.ELIGIBILITY);
const identityCenterService = new IdentityCenterService();
const orgsClient = new OrganizationsClient({ region: CONFIG.AWS.REGION });

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    console.log('Get Eligibility Event:', JSON.stringify(event));

    // Get user from token/claims
    const userEmail = event.requestContext.authorizer?.claims?.email;
    if (!userEmail) {
      return {
        statusCode: 401,
        body: JSON.stringify({ error: ERRORS.UNAUTHORIZED }),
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

    // Get eligibility policies for user and their groups
    const entityIds = [user.userId, ...user.groupIds];
    const eligibilityPolicies: EligibilityPolicy[] = [];

    for (const entityId of entityIds) {
      const policy = await eligibilityTable.getItem<EligibilityPolicy>({ id: entityId });
      if (policy) {
        eligibilityPolicies.push(policy);
      }
    }

    if (eligibilityPolicies.length === 0) {
      return {
        statusCode: 200,
        body: JSON.stringify({
          accounts: [],
          permissionSets: [],
          maxDurationHours: 0,
        }),
      };
    }

    // Aggregate eligible accounts
    const accountMap = new Map<string, { id: string; name: string }>();
    eligibilityPolicies.forEach((policy) => {
      policy.accounts.forEach((account) => {
        accountMap.set(account.id, account);
      });
    });

    // Aggregate eligible permission sets
    const permissionSetMap = new Map<string, { arn: string; name: string; duration: string }>();
    eligibilityPolicies.forEach((policy) => {
      policy.permissionSets.forEach((ps) => {
        permissionSetMap.set(ps.arn, ps);
      });
    });

    // Get max duration
    const maxDuration = Math.max(...eligibilityPolicies.map((p) => p.maxDurationHours));

    // Filter accounts where user has readonly access
    const accountsWithAccess: Array<{ id: string; name: string; hasReadonlyAccess: boolean }> = [];
    
    for (const [accountId, account] of accountMap.entries()) {
      const assignments = await identityCenterService.getUserAccountAssignments(
        user.userId,
        accountId
      );
      accountsWithAccess.push({
        ...account,
        hasReadonlyAccess: assignments.length > 0,
      });
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        accounts: accountsWithAccess.filter((a) => a.hasReadonlyAccess),
        permissionSets: Array.from(permissionSetMap.values()),
        maxDurationHours: maxDuration,
      }),
    };
  } catch (error) {
    console.error('Error getting eligibility:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};
