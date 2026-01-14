/**
 * Access request service
 */

import { apiClient } from '../config/api';

export interface AccessRequest {
  id: string;
  userId: string;
  userEmail: string;
  accountId: string;
  accountName: string;
  permissionSetArn: string;
  permissionSetName: string;
  requestedStartTime: string;
  durationHours: number;
  justification: string;
  ticketNumber?: string;
  source: 'web_app' | 'jira_itsm';
  status: string;
  approverEmail?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRequestInput {
  accountId: string;
  accountName: string;
  permissionSetArn: string;
  permissionSetName: string;
  requestedStartTime: string;
  durationHours: number;
  justification: string;
  ticketNumber?: string;
  source: 'web_app' | 'jira_itsm';
}

export interface EligibilityResponse {
  accounts: Array<{
    id: string;
    name: string;
    hasReadonlyAccess: boolean;
  }>;
  permissionSets: Array<{
    arn: string;
    name: string;
    duration: string;
  }>;
  maxDurationHours: number;
}

export const requestService = {
  /**
   * Create a new access request
   */
  async createRequest(input: CreateRequestInput): Promise<AccessRequest> {
    const response = await apiClient.post<{ request: AccessRequest }>('/requests', input);
    return response.data.request;
  },

  /**
   * Get user's eligibility (accounts and permission sets)
   */
  async getEligibility(): Promise<EligibilityResponse> {
    const response = await apiClient.get<EligibilityResponse>('/eligibility');
    return response.data;
  },

  /**
   * List user's access requests
   */
  async listRequests(): Promise<AccessRequest[]> {
    const response = await apiClient.get<{ requests: AccessRequest[] }>('/requests');
    return response.data.requests;
  },

  /**
   * Get a specific request by ID
   */
  async getRequest(requestId: string): Promise<AccessRequest> {
    const response = await apiClient.get<{ request: AccessRequest }>(`/requests/${requestId}`);
    return response.data.request;
  },

  /**
   * Approve or reject a request
   */
  async updateRequestStatus(
    requestId: string,
    action: 'approve' | 'reject',
    comment?: string
  ): Promise<AccessRequest> {
    const response = await apiClient.post<{ request: AccessRequest }>('/requests/approve', {
      requestId,
      action,
      comment,
    });
    return response.data.request;
  },

  /**
   * Revoke active access
   */
  async revokeAccess(requestId: string): Promise<void> {
    await apiClient.post(`/requests/${requestId}/revoke`);
  },
};
