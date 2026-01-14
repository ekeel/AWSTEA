/**
 * Shared configuration and constants
 */

export const CONFIG = {
  TABLES: {
    REQUESTS: process.env.REQUESTS_TABLE_NAME || 'awstea-requests',
    ELIGIBILITY: process.env.ELIGIBILITY_TABLE_NAME || 'awstea-eligibility',
    APPROVALS: process.env.APPROVALS_TABLE_NAME || 'awstea-approvals',
    SETTINGS: process.env.SETTINGS_TABLE_NAME || 'awstea-settings',
  },
  STEP_FUNCTIONS: {
    APPROVAL_ARN: process.env.APPROVAL_STATE_MACHINE_ARN || '',
    GRANT_ARN: process.env.GRANT_STATE_MACHINE_ARN || '',
    REVOKE_ARN: process.env.REVOKE_STATE_MACHINE_ARN || '',
  },
  IAM_IDENTITY_CENTER: {
    INSTANCE_ARN: process.env.IDENTITY_CENTER_INSTANCE_ARN || '',
    IDENTITY_STORE_ID: process.env.IDENTITY_STORE_ID || '',
  },
  JIRA: {
    URL: process.env.JIRA_URL || '',
    USERNAME: process.env.JIRA_USERNAME || '',
    API_TOKEN: process.env.JIRA_API_TOKEN || '',
    PROJECT_KEY: process.env.JIRA_PROJECT_KEY || '',
  },
  NOTIFICATIONS: {
    SES_SOURCE_EMAIL: process.env.SES_SOURCE_EMAIL || '',
    SNS_TOPIC_ARN: process.env.SNS_TOPIC_ARN || '',
  },
  AWS: {
    REGION: process.env.AWS_REGION || 'us-east-1',
    ACCOUNT_ID: process.env.AWS_ACCOUNT_ID || '',
    AFT_HUB_ACCOUNT_ID: process.env.AFT_HUB_ACCOUNT_ID || '',
  },
};

export const DURATION_LIMITS = {
  MIN_HOURS: 1,
  MAX_HOURS: 4,
  DEFAULT_HOURS: 2,
};

export const ERRORS = {
  UNAUTHORIZED: 'Unauthorized access',
  INVALID_REQUEST: 'Invalid request parameters',
  NOT_FOUND: 'Resource not found',
  ALREADY_EXISTS: 'Resource already exists',
  INSUFFICIENT_PERMISSIONS: 'Insufficient permissions',
  INVALID_DURATION: `Duration must be between ${DURATION_LIMITS.MIN_HOURS} and ${DURATION_LIMITS.MAX_HOURS} hours`,
  NO_ELIGIBILITY: 'User does not have eligibility for this account',
  APPROVAL_REQUIRED: 'Request requires approval',
  JIRA_ERROR: 'Failed to create Jira ticket',
};
