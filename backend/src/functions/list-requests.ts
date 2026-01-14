/**
 * Lambda handler for listing user's access requests
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDBService } from '../shared/dynamodb';
import { IdentityCenterService } from '../shared/identity-center';
import { CONFIG, ERRORS } from '../shared/config';
import { AccessRequest } from '../types';

const requestsTable = new DynamoDBService(CONFIG.TABLES.REQUESTS);
const identityCenterService = new IdentityCenterService();

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    console.log('List Requests Event:', JSON.stringify(event));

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

    // Get all requests (in production, use GSI for userId)
    const allRequests = await requestsTable.scan<AccessRequest>();
    
    // Filter requests for this user
    const userRequests = allRequests.filter((req) => req.userId === user.userId);

    // Sort by creation date, most recent first
    userRequests.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    return {
      statusCode: 200,
      body: JSON.stringify({
        requests: userRequests,
        count: userRequests.length,
      }),
    };
  } catch (error) {
    console.error('Error listing requests:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};
