# AWSTEA Deployment Guide

## Prerequisites

Before deploying AWSTEA, ensure you have:

1. **AWS Environment Setup**
   - AWS Organizations with multiple accounts
   - AWS IAM Identity Center (formerly SSO) enabled
   - AWS Account Factory for Terraform (AFT) deployed
   - Google Workspace as Identity Provider configured in IAM Identity Center

2. **Required Tools**
   - AWS CLI v2 (configured with appropriate credentials)
   - Terraform 1.5+ or Terragrunt 0.50+
   - Node.js 18+ and npm/yarn
   - Git

3. **AWS Permissions**
   - Administrator access to the management/hub account
   - Permissions to create IAM roles, Lambda functions, DynamoDB tables, etc.

## Architecture Overview

AWSTEA consists of:
- **Backend**: Lambda functions for API and workflows
- **Frontend**: React SPA hosted on S3/CloudFront or Amplify
- **Database**: DynamoDB tables for requests, policies, and settings
- **Orchestration**: Step Functions for grant/revoke workflows
- **Scheduling**: EventBridge rules for time-based execution
- **Authentication**: Cognito integrated with IAM Identity Center

## Step 1: Configure Environment

1. Clone the repository:
```bash
git clone <repository-url>
cd AWSTEA
```

2. Update `infrastructure/env.hcl` with your environment details:
   - AWS account IDs
   - IAM Identity Center instance ARN
   - Identity Store ID
   - AFT hub account details
   - Domain name (if using custom domain)
   - Google IdP configuration

## Step 2: Build Backend

1. Install dependencies and build:
```bash
cd backend
npm install
npm run build
npm run package
```

This will create Lambda deployment packages in `backend/dist`.

## Step 3: Deploy Infrastructure

### Using Terragrunt (Recommended)

1. Initialize Terragrunt:
```bash
cd infrastructure
terragrunt run-all init
```

2. Review the plan:
```bash
terragrunt run-all plan
```

3. Deploy all modules:
```bash
terragrunt run-all apply
```

### Using Terraform

1. Navigate to each module directory and deploy manually:
```bash
cd infrastructure/environments/dev/dynamodb
terraform init
terraform plan
terraform apply

cd ../lambda
terraform init
terraform plan
terraform apply

# Repeat for other modules
```

## Step 4: Initialize Database

After deploying infrastructure, initialize the settings table:

```bash
aws dynamodb put-item \
  --table-name awstea-settings \
  --item file://scripts/initial-settings.json
```

Create initial settings file (`scripts/initial-settings.json`):
```json
{
  "id": { "S": "system" },
  "requestSources": {
    "M": {
      "webApp": { "BOOL": true },
      "jiraItsm": { "BOOL": false }
    }
  },
  "minDurationHours": { "N": "1" },
  "maxDurationHours": { "N": "4" },
  "defaultDurationHours": { "N": "2" },
  "requireApprovalByDefault": { "BOOL": true },
  "requireTicketNumber": { "BOOL": false }
}
```

## Step 5: Configure Eligibility Policies

Create eligibility policies for users/groups:

1. Via AWS CLI:
```bash
aws dynamodb put-item \
  --table-name awstea-eligibility \
  --item file://policies/eligibility-example.json
```

2. Via the web interface (after deployment)

Example policy:
```json
{
  "id": { "S": "user-12345" },
  "entityType": { "S": "user" },
  "entityId": { "S": "user-12345" },
  "entityName": { "S": "john.doe@example.com" },
  "accounts": {
    "L": [
      {
        "M": {
          "id": { "S": "123456789012" },
          "name": { "S": "Production" }
        }
      }
    ]
  },
  "permissionSets": {
    "L": [
      {
        "M": {
          "arn": { "S": "arn:aws:sso:::permissionSet/ssoins-xxx/ps-xxx" },
          "name": { "S": "AdministratorAccess" },
          "duration": { "S": "PT1H" }
        }
      }
    ]
  },
  "maxDurationHours": { "N": "4" },
  "approvalRequired": { "BOOL": true }
}
```

## Step 6: Deploy Frontend

1. Build frontend:
```bash
cd frontend
npm install
npm run build
```

2. Deploy to S3 + CloudFront or AWS Amplify:

**Option A: S3 + CloudFront**
```bash
aws s3 sync dist/ s3://your-frontend-bucket/
aws cloudfront create-invalidation --distribution-id YOUR_DIST_ID --paths "/*"
```

**Option B: AWS Amplify**
```bash
amplify init
amplify add hosting
amplify publish
```

## Step 7: Configure IAM Identity Center

1. Add AWSTEA as a custom SAML 2.0 application in IAM Identity Center
2. Configure redirect URLs and attributes
3. Assign users/groups to the application

## Step 8: Testing

1. Log in to AWS Access Portal
2. Click on AWSTEA application
3. Create a test access request
4. Verify approval workflow
5. Confirm access is granted at scheduled time
6. Verify access is revoked after duration expires

## Jira Integration (Optional)

If enabling Jira ITSM integration:

1. Create Jira API token
2. Store credentials in AWS Secrets Manager
3. Update Lambda environment variables with Jira configuration
4. Configure Jira webhook to call AWSTEA API
5. Test request creation from Jira

## Monitoring and Logging

- CloudWatch Logs: `/aws/lambda/awstea-*` and `/aws/states/awstea-*`
- X-Ray tracing enabled for all Lambda functions
- CloudWatch metrics for API Gateway and Step Functions
- DynamoDB streams for audit trail

## Troubleshooting

### Requests not being created
- Check CloudWatch logs for Lambda functions
- Verify IAM permissions for Lambda execution roles
- Check eligibility policies are correctly configured

### Access not being granted
- Verify Step Functions execution logs
- Check IAM Identity Center assignment creation status
- Ensure AFT hub account role is correctly configured

### Authentication issues
- Verify Cognito configuration
- Check IAM Identity Center SAML configuration
- Ensure Google IdP is correctly configured

## Security Considerations

1. **Least Privilege**: Grant only necessary permissions in eligibility policies
2. **Session Duration**: Configure short session durations (1 hour recommended)
3. **Monitoring**: Enable CloudTrail logging for all access
4. **Approval**: Require approval for sensitive accounts
5. **MFA**: Enforce MFA for AWS Access Portal

## Maintenance

### Regular Tasks
- Review and update eligibility policies
- Monitor CloudWatch logs for errors
- Review access patterns and adjust policies
- Update Lambda functions with security patches

### Backup
- DynamoDB point-in-time recovery is enabled
- Terraform state is backed up in S3

## Cost Optimization

- Lambda functions use on-demand pricing
- DynamoDB uses PAY_PER_REQUEST mode
- Consider Reserved Capacity for high-volume usage
- Monitor CloudWatch costs

## Support

For issues or questions:
1. Check CloudWatch logs
2. Review GitHub issues
3. Contact your AWS support team

## References

- [AWS IAM Identity Center Documentation](https://docs.aws.amazon.com/singlesignon/)
- [AWS TEAM Project](https://github.com/aws-samples/iam-identity-center-team)
- [AWS AFT Documentation](https://docs.aws.amazon.com/controltower/latest/userguide/aft-overview.html)
