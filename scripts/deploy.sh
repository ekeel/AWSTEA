#!/bin/bash

# Deployment script for AWSTEA

set -e

echo "================================================================"
echo "AWSTEA Deployment Script"
echo "================================================================"
echo ""

# Check for required tools
command -v aws >/dev/null 2>&1 || { echo "Error: AWS CLI is required but not installed. Aborting." >&2; exit 1; }
command -v terraform >/dev/null 2>&1 || command -v terragrunt >/dev/null 2>&1 || { echo "Error: Terraform or Terragrunt is required but not installed. Aborting." >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "Error: Node.js is required but not installed. Aborting." >&2; exit 1; }

# Get AWS account info
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
echo "Deploying to AWS Account: $AWS_ACCOUNT_ID"
echo ""

# Ask for confirmation
read -p "Continue with deployment? (yes/no): " confirm
if [ "$confirm" != "yes" ]; then
    echo "Deployment cancelled."
    exit 0
fi

echo ""
echo "Step 1: Building backend..."
echo "================================================================"
./scripts/build-backend.sh

echo ""
echo "Step 2: Deploying infrastructure..."
echo "================================================================"
cd infrastructure

if command -v terragrunt >/dev/null 2>&1; then
    echo "Using Terragrunt..."
    terragrunt run-all init
    terragrunt run-all apply -auto-approve
else
    echo "Using Terraform..."
    # Deploy modules in order
    for module in dynamodb lambda api-gateway step-functions; do
        echo "Deploying $module..."
        cd "environments/dev/$module"
        terraform init
        terraform apply -auto-approve
        cd ../../..
    done
fi

cd ..

echo ""
echo "Step 3: Initializing database..."
echo "================================================================"

# Create initial settings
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
  "requireTicketNumber": {"BOOL": false}
}
EOF

aws dynamodb put-item \
    --table-name awstea-settings \
    --item file:///tmp/awstea-settings.json

echo "✓ Settings initialized"

echo ""
echo "Step 4: Building frontend..."
echo "================================================================"
cd frontend
npm install
npm run build
cd ..

echo ""
echo "================================================================"
echo "Deployment Complete!"
echo "================================================================"
echo ""
echo "Next Steps:"
echo "1. Configure IAM Identity Center application"
echo "2. Create eligibility policies for users/groups"
echo "3. Configure approval policies for accounts"
echo "4. Deploy frontend to S3 + CloudFront or Amplify"
echo "5. Test the application"
echo ""
echo "See docs/deployment.md for detailed instructions"
echo ""
