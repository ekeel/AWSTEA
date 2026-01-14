# AWS Temporary Elevated Access (AWSTEA)

A temporary access escalation system for AWS accounts that provides time-bound elevated access through an approval-based workflow.

## Features

- **Multiple Request Channels**: Accept requests via custom web app or Jira ITSM (configurable)
- **Eligibility-Based Access**: Users can only request access to accounts they have readonly access to
- **Time-Bound Access**: Access requests limited to 1-4 hours
- **Scheduled Access**: Request access for future dates/times
- **Automatic Revocation**: Escalations automatically removed after time expires
- **AWS AFT Integration**: Grants access through AWS Account Factory for Terraform (AFT)
- **Google Authentication**: Users authenticate via AWS Access Portal with Google accounts

## Architecture

The system consists of:

- **Frontend**: React TypeScript SPA
- **Backend API**: Node.js/TypeScript with AWS Lambda
- **Infrastructure**: Terraform/Terragrunt for IaC
- **Database**: DynamoDB for request/policy storage
- **Orchestration**: AWS Step Functions for workflows
- **Scheduling**: EventBridge for time-based execution
- **Authentication**: AWS IAM Identity Center with Google IdP

## Project Structure

```
.
├── backend/                 # Backend Lambda functions
│   ├── api/                # API Gateway handlers
│   ├── functions/          # Core Lambda functions
│   └── shared/             # Shared utilities
├── frontend/               # React TypeScript frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   └── services/      # API services
├── infrastructure/         # Terraform/Terragrunt
│   ├── modules/           # Reusable Terraform modules
│   └── environments/      # Environment configurations
├── docs/                  # Documentation
└── scripts/               # Deployment and utility scripts
```

## Prerequisites

- AWS Organizations with IAM Identity Center enabled
- AWS AFT (Account Factory for Terraform) deployed
- Google Workspace configured as IdP for IAM Identity Center
- Node.js 18+ and npm/yarn
- Terraform 1.5+ or Terragrunt 0.50+
- AWS CLI configured with appropriate credentials

## Quick Start

Choose your setup approach:

- **[Quick Start Guide](docs/quick-start.md)** - Get up and running in 30 minutes
- **[In-Depth Setup Guide](docs/setup-guide.md)** - Comprehensive setup with detailed explanations
- **[Deployment Reference](docs/deployment.md)** - Complete deployment documentation

### Fast Track (5 steps)

```bash
# 1. Clone and configure
git clone https://github.com/ekeel/AWSTEA.git
cd AWSTEA
# Edit infrastructure/env.hcl with your AWS details

# 2. Deploy everything
./scripts/deploy.sh

# 3. Create your first policy
# See docs/quick-start.md for policy examples

# 4. Configure IAM Identity Center
# Add AWSTEA as custom SAML 2.0 application

# 5. Test!
# Create a test request and verify the workflow
```

For detailed step-by-step instructions, see the [Quick Start Guide](docs/quick-start.md).

## Configuration

Key configuration options in `infrastructure/config.yaml`:

- `request_sources`: Enable web_app, jira_itsm, or both
- `min_duration_hours`: Minimum access duration (default: 1)
- `max_duration_hours`: Maximum access duration (default: 4)
- `jira_url`: Jira instance URL (if Jira integration enabled)

## License

MIT-0 License - See [LICENSE](LICENSE) for details.

## References

This solution is inspired by and references the [AWS TEAM project](https://github.com/aws-samples/iam-identity-center-team).
