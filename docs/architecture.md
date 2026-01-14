# AWSTEA Architecture

## Overview

AWSTEA (AWS Temporary Elevated Access) is a comprehensive solution for managing time-bound elevated access to AWS accounts. The system is built on AWS serverless services and follows AWS best practices for security and scalability.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        AWS Access Portal                             │
│                      (Google Authentication)                         │
└────────────────┬────────────────────────────────────────────────────┘
                 │
                 ├──> Web App (React SPA)
                 │    - Create requests
                 │    - View status
                 │    - Approve requests
                 │
                 └──> Jira ITSM (Optional)
                      - Webhook integration
                      - Ticket creation
                      
┌─────────────────────────────────────────────────────────────────────┐
│                           API Layer                                  │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │  API Gateway + Cognito Authorizer                           │   │
│  └────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
                 │
                 ├──> Lambda: Create Request
                 ├──> Lambda: Approve/Reject Request
                 ├──> Lambda: List Requests
                 ├──> Lambda: Get Eligibility
                 └──> Lambda: Revoke Access
                 
┌─────────────────────────────────────────────────────────────────────┐
│                      Orchestration Layer                             │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │  Step Functions State Machines                              │   │
│  │  - Grant Workflow                                           │   │
│  │  - Revoke Workflow                                          │   │
│  └────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
                 │
                 ├──> Lambda: Grant Access
                 │    └──> IAM Identity Center API
                 │         (CreateAccountAssignment)
                 │
                 └──> Lambda: Revoke Access
                      └──> IAM Identity Center API
                           (DeleteAccountAssignment)
                           
┌─────────────────────────────────────────────────────────────────────┐
│                         Storage Layer                                │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │  DynamoDB Tables                                            │   │
│  │  - Requests (with DynamoDB Streams)                        │   │
│  │  - Eligibility Policies                                     │   │
│  │  - Approval Policies                                        │   │
│  │  - System Settings                                          │   │
│  └────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                        Scheduling Layer                              │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │  EventBridge Rules                                          │   │
│  │  - Trigger access at scheduled time                         │   │
│  │  - Auto-revoke after duration                              │   │
│  └────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                      IAM Identity Center                             │
│  - Permission Set Assignments                                        │
│  - User/Group Management                                             │
│  - Google IdP Integration                                            │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                        AFT Hub Account                               │
│  - Centralized access management                                     │
│  - Cross-account role assumptions                                    │
└─────────────────────────────────────────────────────────────────────┘
```

## Component Details

### 1. Frontend Layer

**Web Application (React + Cloudscape)**
- Single Page Application (SPA)
- Hosted on S3 + CloudFront or AWS Amplify
- Uses Cloudscape Design System (AWS UI components)
- Authenticated via Cognito with IAM Identity Center federation

**Key Features:**
- Request creation form with account/permission set selection
- Request status dashboard
- Approval interface for approvers
- Real-time status updates

### 2. API Layer

**API Gateway + Lambda**
- RESTful API for all operations
- Cognito authorizer for authentication
- Lambda functions for business logic
- CORS enabled for web app access

**Endpoints:**
- `POST /requests` - Create access request
- `GET /requests` - List user's requests
- `GET /requests/{id}` - Get request details
- `POST /requests/approve` - Approve/reject request
- `POST /requests/{id}/revoke` - Revoke active access
- `GET /eligibility` - Get user's eligible accounts/permissions

### 3. Lambda Functions

**Create Request Function**
- Validates request parameters
- Checks user eligibility
- Verifies readonly access to account
- Creates request in DynamoDB
- Triggers approval workflow if needed
- Sends notifications

**Approve Request Function**
- Validates approver permissions
- Updates request status
- Triggers scheduling workflow
- Sends notifications

**Grant Access Function**
- Creates IAM Identity Center account assignment
- Updates request status to "active"
- Sends activation notification
- Calculates end time for revocation

**Revoke Access Function**
- Deletes IAM Identity Center account assignment
- Updates request status to "expired"
- Sends completion notification

**Schedule Trigger Function**
- Triggered by EventBridge at scheduled time
- Initiates grant workflow
- Handles scheduling logic

**Get Eligibility Function**
- Retrieves user's eligibility policies
- Filters accounts with readonly access
- Returns available permission sets

### 4. Step Functions Workflows

**Grant Workflow**
1. Grant Access (Lambda)
2. Wait (Duration specified in request)
3. Revoke Access (Lambda)
4. Handle Errors

**Approval Workflow**
1. Check Approval Requirements
2. Notify Approvers
3. Wait for Approval/Rejection
4. Update Request Status

### 5. Database Layer (DynamoDB)

**Requests Table**
- Primary Key: `id` (request ID)
- GSI: `userId-index` for user queries
- GSI: `status-index` for status-based queries
- DynamoDB Streams enabled for event-driven processing
- TTL enabled for automatic cleanup

**Eligibility Table**
- Primary Key: `id` (user/group ID)
- Stores accounts, permission sets, and policies per entity
- Defines max duration and approval requirements

**Approvals Table**
- Primary Key: `id` (account/OU ID)
- Maps accounts/OUs to approver groups

**Settings Table**
- Primary Key: `id` (always "system")
- Stores system-wide configuration
- Request source settings (web app, Jira)
- Duration limits
- Notification configuration

### 6. Scheduling Layer (EventBridge)

**Schedule Rules**
- Created dynamically for each approved request
- Triggers grant workflow at specified start time
- Automatically deleted after execution

### 7. Notification System

**SES (Simple Email Service)**
- Email notifications for status changes
- Customizable templates
- Sent to requesters and approvers

**SNS (Simple Notification Service)**
- Pub/Sub for audit notifications
- Integration with external systems
- Can trigger additional workflows

### 8. IAM Identity Center Integration

**Account Assignment Operations**
- `CreateAccountAssignment` - Grant access
- `DeleteAccountAssignment` - Revoke access
- `ListAccountAssignments` - Check current access

**Permission Sets**
- Pre-configured in IAM Identity Center
- Referenced by ARN in eligibility policies
- Session duration configured per permission set

### 9. Jira Integration (Optional)

**Webhook Receiver**
- Lambda function to receive Jira webhooks
- Parses ticket data into request format
- Creates requests automatically

**Jira API Client**
- Creates tickets for requests (if configured)
- Updates ticket status based on request status
- Adds comments for audit trail

## Data Flow

### Request Creation Flow

1. User logs into AWS Access Portal (Google auth)
2. Accesses AWSTEA web app
3. Selects account and permission set from eligible options
4. Submits request with justification
5. API Gateway authenticates via Cognito
6. Create Request Lambda validates and stores in DynamoDB
7. If approval required:
   - Approvers notified via email
   - Request status: "pending"
8. If no approval required:
   - Request status: "scheduled"
   - EventBridge rule created for start time

### Approval Flow

1. Approver receives email notification
2. Logs into AWSTEA web app
3. Reviews request details
4. Approves or rejects
5. Approve Request Lambda updates status
6. Notifications sent to requester
7. EventBridge rule created for scheduled start

### Grant Flow

1. EventBridge triggers Schedule Trigger Lambda at start time
2. Step Functions Grant Workflow starts
3. Grant Access Lambda creates IAM Identity Center assignment
4. Request status updated to "active"
5. Notification sent to requester
6. Workflow waits for duration (1-4 hours)
7. Revoke Access Lambda deletes assignment
8. Request status updated to "expired"
9. Notification sent

### Revoke Flow (Manual)

1. User or approver clicks "Revoke" in web app
2. Revoke Access Lambda called directly
3. IAM Identity Center assignment deleted
4. Request status updated to "revoked"
5. Notification sent

## Security Considerations

### Authentication & Authorization
- All API calls authenticated via Cognito
- User identity verified against IAM Identity Center
- Eligibility checked before request creation
- Approval permissions validated

### Least Privilege
- Lambda execution roles have minimal permissions
- Permission sets configured with least privilege
- Session duration limited (default 1 hour)

### Audit Trail
- All operations logged to CloudWatch
- DynamoDB streams capture state changes
- SNS notifications provide audit feed
- CloudTrail logs all AWS API calls

### Data Protection
- DynamoDB encryption at rest
- API Gateway uses TLS 1.2+
- Secrets stored in AWS Secrets Manager
- No sensitive data in Lambda environment variables

## Scalability

- Serverless architecture scales automatically
- DynamoDB PAY_PER_REQUEST mode
- Lambda concurrency limits configurable
- Step Functions handles long-running workflows
- EventBridge schedules scale to thousands of rules

## High Availability

- Multi-AZ deployment (DynamoDB, Lambda)
- No single point of failure
- CloudFront CDN for frontend
- Automatic failover for AWS services

## Cost Optimization

- Pay-per-use pricing model
- No idle resource costs
- DynamoDB on-demand billing
- Lambda execution only when needed
- EventBridge rules created/deleted as needed

## Monitoring & Observability

### CloudWatch Metrics
- Lambda execution metrics
- API Gateway request metrics
- Step Functions execution metrics
- DynamoDB operation metrics

### CloudWatch Logs
- Structured JSON logging
- Log aggregation for debugging
- Log Insights queries for analysis

### X-Ray Tracing
- End-to-end request tracing
- Performance bottleneck identification
- Service map visualization

### CloudWatch Alarms
- Lambda error rates
- API Gateway 4xx/5xx errors
- Step Functions failures
- DynamoDB throttling

## Disaster Recovery

### Backup Strategy
- DynamoDB point-in-time recovery enabled
- Terraform state in S3 with versioning
- CloudFormation stacks for infrastructure
- Regular snapshots of configuration

### Recovery Procedures
- Infrastructure redeployment via Terraform
- Data restoration from DynamoDB backups
- Configuration import from backups
- RTO: < 1 hour, RPO: < 5 minutes

## Future Enhancements

- Multi-region deployment
- Advanced analytics dashboard
- ML-based anomaly detection
- Integration with AWS Security Hub
- Mobile application
- Slack integration
- Teams integration
- Custom workflows per account
