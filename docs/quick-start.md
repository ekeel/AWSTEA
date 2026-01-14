# AWSTEA Quick Start Guide

Get AWSTEA up and running in 30 minutes!

## Prerequisites Checklist

Before you begin, ensure you have:

- [ ] AWS Organizations with IAM Identity Center enabled
- [ ] AWS AFT (Account Factory for Terraform) deployed
- [ ] Google Workspace configured as IdP in IAM Identity Center
- [ ] At least one AWS account with users having readonly access
- [ ] AWS CLI v2 installed and configured
- [ ] Node.js 18+ and npm installed
- [ ] Terraform 1.5+ or Terragrunt 0.50+ installed
- [ ] Git installed

## Quick Setup (5 Steps)

### Step 1: Clone and Configure (5 minutes)

```bash
# Clone the repository
git clone https://github.com/ekeel/AWSTEA.git
cd AWSTEA

# Install dependencies
npm install
```

Edit `infrastructure/env.hcl` with your AWS details:

```hcl
locals {
  environment        = "dev"
  aws_region         = "us-east-1"
  aws_account_id     = "123456789012"     # ← YOUR ACCOUNT ID
  aft_hub_account_id = "098765432109"     # ← AFT HUB ACCOUNT ID
  
  # Get these from IAM Identity Center console
  identity_center_instance_arn = "arn:aws:sso:::instance/ssoins-xxxxxxxxxxxxxxxx"
  identity_store_id           = "d-xxxxxxxxxx"
  
  # Email for notifications
  ses_source_email = "awstea@example.com"  # ← YOUR EMAIL
  
  # Enable web app requests
  enable_web_app_requests  = true
  enable_jira_itsm_requests = false  # Set to true if using Jira
}
```

### Step 2: Deploy Infrastructure (10 minutes)

```bash
# Run the automated deployment script
./scripts/deploy.sh
```

This will:
- Build the backend Lambda functions
- Deploy all infrastructure (DynamoDB, Lambda, API Gateway, Step Functions)
- Initialize the settings table

**Expected output:**
```
✓ DynamoDB tables created
✓ Lambda functions deployed
✓ API Gateway configured
✓ Step Functions created
✓ Settings initialized
```

### Step 3: Create Your First Policy (3 minutes)

Create an eligibility policy for your user:

```bash
# Get your user ID from IAM Identity Center
aws identitystore list-users \
  --identity-store-id d-xxxxxxxxxx \
  --filters AttributePath=UserName,AttributeValue=your.email@example.com

# Copy the UserId from output, then create policy
cat > my-policy.json <<EOF
{
  "id": {"S": "USER-ID-FROM-ABOVE"},
  "entityType": {"S": "user"},
  "entityId": {"S": "USER-ID-FROM-ABOVE"},
  "entityName": {"S": "your.email@example.com"},
  "accounts": {
    "L": [
      {
        "M": {
          "id": {"S": "123456789012"},
          "name": {"S": "Dev Account"}
        }
      }
    ]
  },
  "permissionSets": {
    "L": [
      {
        "M": {
          "arn": {"S": "arn:aws:sso:::permissionSet/ssoins-xxx/ps-xxx"},
          "name": {"S": "PowerUserAccess"},
          "duration": {"S": "PT1H"}
        }
      }
    ]
  },
  "maxDurationHours": {"N": "4"},
  "approvalRequired": {"BOOL": false}
}
EOF

# Upload to DynamoDB
aws dynamodb put-item \
  --table-name awstea-eligibility \
  --item file://my-policy.json
```

**Pro Tip:** Set `approvalRequired` to `false` for testing!

### Step 4: Deploy Frontend (5 minutes)

```bash
# Build the frontend
cd frontend
npm install
npm run build

# Option A: Deploy to S3 (Quick)
aws s3 mb s3://awstea-frontend-$AWS_ACCOUNT_ID
aws s3 sync dist/ s3://awstea-frontend-$AWS_ACCOUNT_ID --acl public-read

# Option B: Use AWS Amplify (Recommended for production)
amplify init
amplify add hosting
amplify publish
```

### Step 5: Configure IAM Identity Center (5 minutes)

1. **Go to IAM Identity Center Console**
   - Navigate to: https://console.aws.amazon.com/singlesignon

2. **Add AWSTEA Application**
   - Click "Applications" → "Add application"
   - Choose "Custom SAML 2.0 application"
   - Name: `AWSTEA`

3. **Configure SAML**
   - ACS URL: `https://your-frontend-url/saml/acs`
   - Entity ID: `awstea`
   - Attributes:
     - `email` → `${user:email}`
     - `name` → `${user:name}`

4. **Assign Users**
   - Click "Assign users"
   - Select yourself and any test users
   - Click "Assign users"

## Test Your Setup! 🎉

### 1. Access AWSTEA

```bash
# Get your IAM Identity Center portal URL
aws sso-admin list-instances
```

1. Open the portal URL (e.g., `https://d-xxxxxxxxxx.awsapps.com/start`)
2. Sign in with Google
3. Click the AWSTEA tile

### 2. Create Test Request

1. Click "New Request"
2. Select account: `Dev Account`
3. Select permission set: `PowerUserAccess`
4. Start time: `Now` (or schedule for later)
5. Duration: `2 hours`
6. Justification: `Testing AWSTEA system`
7. Click "Submit Request"

### 3. Verify Access Granted

Since we set `approvalRequired: false`, access should be granted immediately!

**Check the status:**
- Status should change: `Pending` → `Scheduled` → `Active`
- Check your email for notifications
- In ~1 minute, refresh your AWS Access Portal
- You should see the elevated permission set!

### 4. Verify Auto-Revocation

Wait for the duration to expire (or test with 1 hour), then:
- Status should change to: `Expired`
- Elevated permission set disappears from portal
- You receive an email notification

## Troubleshooting

### "No accounts available"
**Problem:** Can't select any accounts in the request form

**Solution:** 
1. Verify you have readonly access to the account in IAM Identity Center
2. Check eligibility policy includes the account
3. Run: `aws dynamodb get-item --table-name awstea-eligibility --key '{"id":{"S":"YOUR-USER-ID"}}'`

### "Request stuck in Pending"
**Problem:** Request status doesn't change

**Solution:**
1. Check CloudWatch Logs: `/aws/lambda/awstea-schedule-trigger`
2. Verify EventBridge rule was created: `aws events list-rules --name-prefix awstea`
3. Check Step Functions execution: `aws stepfunctions list-executions --state-machine-arn YOUR-STATE-MACHINE-ARN`

### "Access not granted"
**Problem:** Status is Active but can't see permission set

**Solution:**
1. Check IAM Identity Center assignments
2. Refresh AWS Access Portal (hard refresh: Ctrl+Shift+R)
3. Check CloudWatch logs for errors
4. Verify AFT hub account role is accessible

### "Build failed"
**Problem:** `npm run build` fails

**Solution:**
```bash
# Clean and rebuild
rm -rf node_modules package-lock.json
npm install
npm run build
```

## Next Steps

Now that AWSTEA is running:

### For Testing
- [ ] Create test requests with different durations
- [ ] Test scheduled future access
- [ ] Enable approval workflow (set `approvalRequired: true`)
- [ ] Create group-based eligibility policies

### For Production
- [ ] Configure custom domain with CloudFront
- [ ] Enable Jira integration (if needed)
- [ ] Set up approval policies for production accounts
- [ ] Configure CloudWatch alarms
- [ ] Review and adjust session duration in permission sets
- [ ] Set up backup and disaster recovery
- [ ] Document your organization's policies

### Security Hardening
- [ ] Enforce MFA on AWS Access Portal
- [ ] Review and minimize permission sets
- [ ] Set up CloudTrail monitoring
- [ ] Configure SNS alerts for critical events
- [ ] Implement budget alerts
- [ ] Regular audit of eligibility policies

## Quick Reference

### Useful Commands

```bash
# List all requests
aws dynamodb scan --table-name awstea-requests

# Get user's eligibility
aws dynamodb get-item \
  --table-name awstea-eligibility \
  --key '{"id":{"S":"USER-ID"}}'

# Check Lambda logs
aws logs tail /aws/lambda/awstea-create-request --follow

# List Step Functions executions
aws stepfunctions list-executions \
  --state-machine-arn $(aws stepfunctions list-state-machines --query 'stateMachines[?name==`awstea-grant`].stateMachineArn' --output text)

# Update system settings
aws dynamodb update-item \
  --table-name awstea-settings \
  --key '{"id":{"S":"system"}}' \
  --update-expression "SET maxDurationHours = :val" \
  --expression-attribute-values '{":val":{"N":"6"}}'
```

### Important URLs

- **AWS Console:** https://console.aws.amazon.com
- **IAM Identity Center:** https://console.aws.amazon.com/singlesignon
- **CloudWatch Logs:** https://console.aws.amazon.com/cloudwatch/home#logsV2:log-groups
- **DynamoDB:** https://console.aws.amazon.com/dynamodbv2/home#tables
- **Step Functions:** https://console.aws.amazon.com/states/home#/statemachines

### Support Resources

- **Documentation:** See `docs/` folder
- **Architecture:** `docs/architecture.md`
- **Full Setup:** `docs/setup-guide.md` (in-depth version)
- **User Guide:** `docs/user-guide.md`
- **GitHub Issues:** https://github.com/ekeel/AWSTEA/issues

## Success! 🚀

You now have a fully functional temporary access escalation system!

**What you achieved:**
- ✅ Deployed serverless infrastructure
- ✅ Configured IAM Identity Center integration
- ✅ Created eligibility policies
- ✅ Tested the complete workflow
- ✅ Set up automatic access revocation

**Remember:**
- Access is time-bound (1-4 hours)
- All actions are logged and auditable
- Access is automatically revoked
- Use least privilege permission sets

---

**Need more details?** Check out the [In-Depth Setup Guide](setup-guide.md) for comprehensive explanations of every component and configuration option.

**Questions?** Open an issue on GitHub or check the troubleshooting section in the full documentation.
