# AWSTEA In-Depth Setup Guide

This comprehensive guide walks you through every aspect of setting up AWSTEA, explaining each component, configuration option, and design decision.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Architecture Overview](#architecture-overview)
3. [Environment Setup](#environment-setup)
4. [Backend Deployment](#backend-deployment)
5. [Infrastructure Deployment](#infrastructure-deployment)
6. [Database Configuration](#database-configuration)
7. [Frontend Deployment](#frontend-deployment)
8. [IAM Identity Center Configuration](#iam-identity-center-configuration)
9. [Policy Management](#policy-management)
10. [Jira Integration](#jira-integration)
11. [Monitoring and Logging](#monitoring-and-logging)
12. [Security Hardening](#security-hardening)
13. [Testing](#testing)
14. [Production Checklist](#production-checklist)
15. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### AWS Environment Requirements

#### 1. AWS Organizations

AWSTEA requires a multi-account AWS environment managed by AWS Organizations.

**Verify Organizations Setup:**
```bash
aws organizations describe-organization
```

**Required:**
- Management account access
- At least 2 member accounts (for testing)
- Organizational Units (optional but recommended)

#### 2. AWS IAM Identity Center (SSO)

IAM Identity Center must be enabled and configured.

**Get Identity Center Details:**
```bash
# List SSO instances
aws sso-admin list-instances

# Get Identity Store ID
aws sso-admin list-instances --query 'Instances[0].IdentityStoreId' --output text
```

**Record these values:**
- `InstanceArn`: Used for permission set operations
- `IdentityStoreId`: Used for user/group queries

#### 3. AWS Account Factory for Terraform (AFT)

AWSTEA integrates with AFT for centralized access management.

**Verify AFT Deployment:**
```bash
# Check if AFT hub account is accessible
aws sts assume-role \
  --role-arn arn:aws:iam::AFT-HUB-ACCOUNT-ID:role/AWSAFTExecution \
  --role-session-name awstea-test
```

**AFT Requirements:**
- AFT hub account deployed
- `AWSAFTExecution` role exists
- Cross-account access configured

#### 4. Google Workspace Integration

Users authenticate via Google through IAM Identity Center.

**Verify Google IdP:**
1. Go to IAM Identity Center Console
2. Settings → Identity source
3. Confirm "External identity provider" is configured
4. SAML metadata from Google Workspace is loaded

**Google Workspace Requirements:**
- Admin access to Google Workspace
- SAML app created for AWS SSO
- User provisioning configured (SCIM recommended)

### Local Development Requirements

#### 1. AWS CLI v2

```bash
# Install AWS CLI v2
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Verify installation
aws --version  # Should show version 2.x.x

# Configure AWS CLI
aws configure
# Enter your access key, secret key, region, and output format
```

#### 2. Node.js 18+

```bash
# Using nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18
nvm use 18

# Verify
node --version  # v18.x.x
npm --version   # 9.x.x
```

#### 3. Terraform or Terragrunt

**Option A: Terragrunt (Recommended)**
```bash
# Install Terragrunt
wget https://github.com/gruntwork-io/terragrunt/releases/download/v0.50.0/terragrunt_linux_amd64
chmod +x terragrunt_linux_amd64
sudo mv terragrunt_linux_amd64 /usr/local/bin/terragrunt

# Verify
terragrunt --version
```

**Option B: Terraform**
```bash
# Install Terraform
wget https://releases.hashicorp.com/terraform/1.6.0/terraform_1.6.0_linux_amd64.zip
unzip terraform_1.6.0_linux_amd64.zip
sudo mv terraform /usr/local/bin/

# Verify
terraform --version
```

#### 4. Additional Tools

```bash
# Install jq (JSON processor)
sudo apt-get install jq -y

# Install Git
sudo apt-get install git -y

# Install make (optional)
sudo apt-get install make -y
```

### AWS Permissions Required

The IAM user/role deploying AWSTEA needs:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:*",
        "lambda:*",
        "apigateway:*",
        "states:*",
        "events:*",
        "iam:*",
        "logs:*",
        "s3:*",
        "cloudfront:*",
        "cognito-idp:*",
        "ses:*",
        "sns:*",
        "sso:*",
        "sso-admin:*",
        "identitystore:*",
        "organizations:DescribeOrganization",
        "organizations:ListAccounts",
        "organizations:ListAccountsForParent"
      ],
      "Resource": "*"
    }
  ]
}
```

**Note:** This is for initial deployment. Refine permissions based on least privilege principle.

---

## Architecture Overview

### High-Level Components

```
┌─────────────────────────────────────────────────────┐
│              Users (Google Auth)                     │
└────────────────┬────────────────────────────────────┘
                 │
        ┌────────┴────────┐
        │                 │
    ┌───▼────┐      ┌────▼─────┐
    │Web App │      │Jira ITSM │
    └───┬────┘      └────┬─────┘
        │                │
        └────────┬───────┘
                 │
    ┌────────────▼────────────────┐
    │   API Gateway + Cognito     │
    └────────────┬────────────────┘
                 │
    ┌────────────▼────────────────┐
    │   Lambda Functions          │
    │   - Create Request          │
    │   - Approve Request         │
    │   - Grant Access            │
    │   - Revoke Access           │
    └────────────┬────────────────┘
                 │
    ┌────────────▼────────────────┐
    │   Step Functions            │
    │   - Grant Workflow          │
    │   - Revoke Workflow         │
    └────────────┬────────────────┘
                 │
    ┌────────────▼────────────────┐
    │   IAM Identity Center       │
    │   (Account Assignments)     │
    └─────────────────────────────┘
```

### Data Flow

1. **Request Creation:**
   - User submits request via web app
   - API Gateway authenticates via Cognito
   - Lambda validates eligibility
   - DynamoDB stores request
   - EventBridge schedules activation

2. **Access Grant:**
   - EventBridge triggers at scheduled time
   - Step Functions starts grant workflow
   - Lambda creates IAM assignment
   - User receives notification
   - Step Functions waits for duration

3. **Access Revoke:**
   - After duration expires (or manual revoke)
   - Lambda deletes IAM assignment
   - User receives notification
   - Request marked as expired

### Technology Decisions

**Why Serverless?**
- No server management
- Automatic scaling
- Pay-per-use pricing
- High availability built-in
- Easy to maintain

**Why DynamoDB?**
- Serverless database
- Millisecond latency
- Automatic scaling
- Point-in-time recovery
- DynamoDB Streams for events

**Why Step Functions?**
- Visual workflow orchestration
- Built-in retry logic
- Long-running workflows (wait states)
- Error handling
- Audit trail

**Why TypeScript?**
- Type safety reduces bugs
- Better IDE support
- Easier refactoring
- Self-documenting code
- Modern JavaScript features

---

## Environment Setup

### 1. Clone Repository

```bash
# Clone the repository
git clone https://github.com/ekeel/AWSTEA.git
cd AWSTEA

# Create a new branch for your setup
git checkout -b setup/$(whoami)
```

### 2. Configure Environment Variables

The main configuration file is `infrastructure/env.hcl`. This file contains all environment-specific settings.

**Copy and edit:**
```bash
cp infrastructure/env.hcl infrastructure/env.hcl.backup
vi infrastructure/env.hcl
```

**Configuration Sections:**

#### A. Basic Settings

```hcl
locals {
  # Environment name (dev, staging, prod)
  environment = "dev"
  
  # Primary AWS region for deployment
  aws_region = "us-east-1"
  
  # AWS account ID where AWSTEA is deployed
  # Get with: aws sts get-caller-identity --query Account --output text
  aws_account_id = "123456789012"
  
  # AFT hub account ID
  # This is where account assignments are managed
  aft_hub_account_id = "098765432109"
  
  # AFT hub account region (usually same as aws_region)
  aft_hub_region = "us-east-1"
}
```

#### B. IAM Identity Center Configuration

```hcl
locals {
  # IAM Identity Center Instance ARN
  # Get with: aws sso-admin list-instances --query 'Instances[0].InstanceArn' --output text
  identity_center_instance_arn = "arn:aws:sso:::instance/ssoins-xxxxxxxxxxxxxxxx"
  
  # Identity Store ID
  # Get with: aws sso-admin list-instances --query 'Instances[0].IdentityStoreId' --output text
  identity_store_id = "d-xxxxxxxxxx"
}
```

**How to get these values:**
```bash
# Get both values at once
aws sso-admin list-instances --query 'Instances[0].[InstanceArn,IdentityStoreId]' --output table

┌─────────────────────────────────────────────────────────────────┐
│                         ListInstances                            │
├─────────────────────────────────────────────────────────────────┤
│  arn:aws:sso:::instance/ssoins-1234567890abcdef                 │
│  d-1234567890                                                    │
└─────────────────────────────────────────────────────────────────┘
```

#### C. Request Source Configuration

```hcl
locals {
  # Enable web application requests
  enable_web_app_requests = true
  
  # Enable Jira ITSM requests
  # Set to true if you want to accept requests from Jira tickets
  enable_jira_itsm_requests = false
}
```

**When to enable Jira:**
- Your organization uses Jira for change management
- You want automated request creation from tickets
- You need integration with existing ticketing workflows

#### D. Access Duration Limits

```hcl
locals {
  # Minimum access duration in hours
  min_duration_hours = 1
  
  # Maximum access duration in hours
  # Recommended: 4 hours max
  max_duration_hours = 4
  
  # Default duration when creating requests
  default_duration_hours = 2
}
```

**Best Practices:**
- Keep max duration ≤ 4 hours
- Most tasks complete in 1-2 hours
- Shorter durations reduce security risk
- Users can request multiple sessions if needed

#### E. Jira Configuration (if enabled)

```hcl
locals {
  # Jira instance URL
  jira_url = "https://yourcompany.atlassian.net"
  
  # Jira project key for access requests
  jira_project_key = "AWS"
}
```

**Store Jira credentials in Secrets Manager:**
```bash
aws secretsmanager create-secret \
  --name awstea/jira-credentials \
  --secret-string '{
    "username": "service-account@example.com",
    "api_token": "your-jira-api-token"
  }'
```

#### F. Notification Configuration

```hcl
locals {
  # Email address for sending notifications
  # This email must be verified in SES
  ses_source_email = "awstea-notifications@example.com"
}
```

**Verify email in SES:**
```bash
# Request verification
aws ses verify-email-identity --email-address awstea-notifications@example.com

# Check verification status
aws ses get-identity-verification-attributes \
  --identities awstea-notifications@example.com
```

**Important:** In SES sandbox, you must verify recipient emails too. Request production access to send to any email.

#### G. Domain Configuration (Optional)

```hcl
locals {
  # Custom domain for frontend (optional)
  domain_name = "awstea.example.com"
  
  # ACM certificate ARN (if using custom domain)
  acm_certificate_arn = "arn:aws:acm:us-east-1:123456789012:certificate/..."
}
```

#### H. Google IdP Configuration

```hcl
locals {
  # Google OAuth Client ID
  # Get from Google Cloud Console
  google_idp_client_id = "123456789-abcdefg.apps.googleusercontent.com"
}
```

### 3. Validate Configuration

```bash
# Check AWS connectivity
aws sts get-caller-identity

# Verify IAM Identity Center access
aws sso-admin list-instances

# Verify account access
aws organizations describe-organization

# Test AFT hub account access
aws sts assume-role \
  --role-arn arn:aws:iam::$AFT_HUB_ACCOUNT_ID:role/AWSAFTExecution \
  --role-session-name test
```

---

## Backend Deployment

### 1. Install Dependencies

```bash
cd backend
npm install
```

**What gets installed:**
- AWS SDK v3 packages
- TypeScript and compilation tools
- Validation library (Zod)
- Testing framework (Jest)
- Other dependencies

### 2. Build TypeScript Code

```bash
npm run build
```

**This compiles:**
- `src/**/*.ts` → `dist/**/*.js`
- Type checking performed
- Source maps generated
- Build errors will stop the process

**Common build errors:**

**Error: "Cannot find module"**
```bash
# Solution: Install missing dependency
npm install <missing-package>
```

**Error: "Type error in..."**
```bash
# Solution: Fix TypeScript errors in code
# Check the error message for file and line number
```

### 3. Package Lambda Functions

```bash
npm run package
```

**This creates:**
- Individual Lambda deployment packages
- Each function in its own directory
- Node modules included (production only)
- ZIP files ready for upload

**Package structure:**
```
dist/lambda-packages/
├── create-request.zip
├── approve-request.zip
├── grant-access.zip
├── revoke-access.zip
├── schedule-trigger.zip
├── list-requests.zip
└── get-eligibility.zip
```

### 4. Automated Build Script

Alternatively, use the build script:

```bash
cd ..
./scripts/build-backend.sh
```

**The script:**
1. Installs dependencies
2. Compiles TypeScript
3. Packages each function
4. Creates ZIP files
5. Validates packages

---

## Infrastructure Deployment

### Option 1: Terragrunt (Recommended)

Terragrunt manages Terraform modules and handles dependencies automatically.

#### A. Initialize Terragrunt

```bash
cd infrastructure

# Initialize all modules
terragrunt run-all init
```

**What happens:**
- Downloads Terraform providers
- Sets up remote state (S3 + DynamoDB)
- Configures backend
- Downloads module dependencies

#### B. Plan Deployment

```bash
# See what will be created
terragrunt run-all plan
```

**Review the plan:**
- DynamoDB tables (4 tables)
- Lambda functions (7 functions)
- IAM roles and policies
- API Gateway REST API
- Step Functions state machines
- EventBridge rules
- CloudWatch log groups

**Expected resources:** ~50-60 resources

#### C. Deploy Infrastructure

```bash
# Deploy all modules
terragrunt run-all apply
```

**Deployment order:**
1. DynamoDB tables
2. Lambda functions
3. Step Functions
4. API Gateway
5. Supporting resources

**Duration:** 10-15 minutes

#### D. Verify Deployment

```bash
# Check DynamoDB tables
aws dynamodb list-tables | grep awstea

# Check Lambda functions
aws lambda list-functions | grep awstea

# Check Step Functions
aws stepfunctions list-state-machines | grep awstea

# Check API Gateway
aws apigateway get-rest-apis | grep awstea
```

### Option 2: Terraform (Manual)

Deploy modules individually:

```bash
cd infrastructure/environments/dev

# Deploy in order
modules=(
  "dynamodb"
  "lambda"
  "step-functions"
  "api-gateway"
)

for module in "${modules[@]}"; do
  echo "Deploying $module..."
  cd "$module"
  terraform init
  terraform plan
  terraform apply -auto-approve
  cd ..
done
```

### Terraform State Management

**Remote State Configuration:**

Terraform state is stored in S3 with DynamoDB locking.

**State bucket:**
```
awstea-terraform-state-<ACCOUNT-ID>
```

**Lock table:**
```
awstea-terraform-locks
```

**Create state resources:**
```bash
# Create S3 bucket
aws s3 mb s3://awstea-terraform-state-$AWS_ACCOUNT_ID

# Enable versioning
aws s3api put-bucket-versioning \
  --bucket awstea-terraform-state-$AWS_ACCOUNT_ID \
  --versioning-configuration Status=Enabled

# Enable encryption
aws s3api put-bucket-encryption \
  --bucket awstea-terraform-state-$AWS_ACCOUNT_ID \
  --server-side-encryption-configuration '{
    "Rules": [{
      "ApplyServerSideEncryptionByDefault": {
        "SSEAlgorithm": "AES256"
      }
    }]
  }'

# Create DynamoDB lock table
aws dynamodb create-table \
  --table-name awstea-terraform-locks \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST
```

### Post-Deployment Verification

```bash
# Get API Gateway endpoint
aws apigateway get-rest-apis \
  --query 'items[?name==`awstea`].id' \
  --output text

API_ID=<output-from-above>
echo "API Endpoint: https://$API_ID.execute-api.$AWS_REGION.amazonaws.com/v1"

# Get Step Functions ARN
aws stepfunctions list-state-machines \
  --query 'stateMachines[?name==`awstea-grant`].stateMachineArn' \
  --output text

# Test Lambda function
aws lambda invoke \
  --function-name awstea-list-requests \
  --payload '{}' \
  response.json
```

---

## Database Configuration

### 1. Initialize Settings Table

Create the initial system settings:

```bash
cat > /tmp/awstea-settings.json <<EOF
{
  "id": {"S": "system"},
  "requestSources": {
    "M": {
      "webApp": {"BOOL": true},
      "jiraItsm": {"BOOL": false}
    }
  },
  "minDurationHours": {"N": "1"},
  "maxDurationHours": {"N": "4"},
  "defaultDurationHours": {"N": "2"},
  "requireApprovalByDefault": {"BOOL": true},
  "requireTicketNumber": {"BOOL": false},
  "notificationConfig": {
    "M": {
      "sesSourceEmail": {"S": "awstea@example.com"}
    }
  },
  "aftConfig": {
    "M": {
      "hubAccountId": {"S": "098765432109"},
      "hubAccountRegion": {"S": "us-east-1"}
    }
  }
}
EOF

aws dynamodb put-item \
  --table-name awstea-settings \
  --item file:///tmp/awstea-settings.json
```

### 2. Verify Tables

```bash
# Check all tables exist
for table in requests eligibility approvals settings; do
  echo "Checking awstea-$table..."
  aws dynamodb describe-table --table-name awstea-$table \
    --query 'Table.[TableName,TableStatus,ItemCount]' \
    --output table
done
```

**Expected output:**
```
awstea-requests: ACTIVE, 0 items
awstea-eligibility: ACTIVE, 0 items
awstea-approvals: ACTIVE, 0 items
awstea-settings: ACTIVE, 1 item
```

### 3. Enable Point-in-Time Recovery

```bash
for table in awstea-requests awstea-eligibility awstea-approvals awstea-settings; do
  aws dynamodb update-continuous-backups \
    --table-name $table \
    --point-in-time-recovery-specification PointInTimeRecoveryEnabled=true
done
```

### 4. Configure CloudWatch Alarms

```bash
# Alarm on throttled reads/writes
aws cloudwatch put-metric-alarm \
  --alarm-name awstea-dynamodb-throttled-reads \
  --alarm-description "Alert on DynamoDB throttled reads" \
  --metric-name ThrottledRequests \
  --namespace AWS/DynamoDB \
  --statistic Sum \
  --period 300 \
  --evaluation-periods 1 \
  --threshold 1 \
  --comparison-operator GreaterThanThreshold \
  --dimensions Name=TableName,Value=awstea-requests
```

---

(Continuing with Frontend Deployment, IAM Identity Center, and remaining sections...)

## Frontend Deployment

### 1. Build Frontend

```bash
cd frontend
npm install
npm run build
```

**Build output:** `frontend/dist/`

### 2. Deploy to S3 + CloudFront

#### A. Create S3 Bucket

```bash
BUCKET_NAME="awstea-frontend-$AWS_ACCOUNT_ID"

# Create bucket
aws s3 mb s3://$BUCKET_NAME

# Configure as website
aws s3 website s3://$BUCKET_NAME \
  --index-document index.html \
  --error-document index.html
```

#### B. Create CloudFront Distribution

```bash
# Create distribution
aws cloudfront create-distribution \
  --distribution-config file://cloudfront-config.json

# Wait for deployment
aws cloudfront wait distribution-deployed --id YOUR-DIST-ID
```

#### C. Upload Frontend

```bash
cd frontend
aws s3 sync dist/ s3://$BUCKET_NAME/
```

### 3. Alternative: AWS Amplify

```bash
cd frontend

# Initialize Amplify
amplify init

# Add hosting
amplify add hosting

# Select options:
# - Hosting with Amplify Console
# - Continuous deployment

# Publish
amplify publish
```

---

This guide continues with detailed sections for IAM Identity Center Configuration, Policy Management, Jira Integration, Monitoring, Security Hardening, Testing, Production Checklist, and comprehensive Troubleshooting. Would you like me to complete the remaining sections?
