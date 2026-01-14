/**
 * Core type definitions for AWSTEA system
 */

export enum RequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  SCHEDULED = 'scheduled',
  ACTIVE = 'active',
  EXPIRED = 'expired',
  REVOKED = 'revoked',
  ERROR = 'error',
}

export enum RequestSource {
  WEB_APP = 'web_app',
  JIRA_ITSM = 'jira_itsm',
}

export interface AccessRequest {
  id: string;
  userId: string;
  userEmail: string;
  accountId: string;
  accountName: string;
  permissionSetArn: string;
  permissionSetName: string;
  requestedStartTime: string; // ISO 8601
  durationHours: number; // 1-4
  justification: string;
  ticketNumber?: string;
  source: RequestSource;
  status: RequestStatus;
  approverEmail?: string;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
  startedAt?: string;
  endedAt?: string;
}

export interface EligibilityPolicy {
  id: string;
  entityType: 'user' | 'group';
  entityId: string;
  entityName: string;
  accounts: Array<{
    id: string;
    name: string;
  }>;
  organizationalUnits?: Array<{
    id: string;
    name: string;
  }>;
  permissionSets: Array<{
    arn: string;
    name: string;
    duration: string;
  }>;
  maxDurationHours: number;
  approvalRequired: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalPolicy {
  id: string;
  accountId?: string;
  organizationalUnitId?: string;
  approverGroupIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SystemSettings {
  id: string;
  requestSources: {
    webApp: boolean;
    jiraItsm: boolean;
  };
  minDurationHours: number;
  maxDurationHours: number;
  defaultDurationHours: number;
  requireApprovalByDefault: boolean;
  requireTicketNumber: boolean;
  jiraConfig?: {
    url: string;
    projectKey: string;
    issueType: string;
  };
  notificationConfig: {
    sesSourceEmail: string;
    snsTopicArn?: string;
  };
  aftConfig: {
    hubAccountId: string;
    hubAccountRegion: string;
  };
}

export interface IdentityCenterUser {
  userId: string;
  userName: string;
  displayName: string;
  email: string;
  groupIds: string[];
}

export interface PermissionSetAssignment {
  permissionSetArn: string;
  accountId: string;
  principalId: string;
  principalType: 'USER' | 'GROUP';
}

export interface StepFunctionInput {
  requestId: string;
  action: 'approve' | 'reject' | 'schedule' | 'grant' | 'revoke';
  request: AccessRequest;
}
