# Changelog

All notable changes to AWSTEA will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-01-14

### Added
- Initial release of AWSTEA (AWS Temporary Elevated Access)
- Core features:
  - Web application for access requests
  - Jira ITSM integration support
  - Configurable request sources
  - Time-bound access (1-4 hours)
  - Scheduled future access
  - Automatic access revocation
  - Approval workflow
  - Email notifications
  - AWS IAM Identity Center integration
  - Google authentication support
  - AWS AFT hub account integration

### Backend
- TypeScript/Node.js Lambda functions
- API Gateway REST API
- DynamoDB for data storage
- Step Functions for workflows
- EventBridge for scheduling
- AWS SDK v3 integration
- Zod for validation

### Frontend
- React TypeScript SPA
- AWS Cloudscape Design System
- Request creation form
- Request dashboard
- Approval interface
- Cognito authentication

### Infrastructure
- Terraform/Terragrunt modules
- DynamoDB tables with encryption
- Lambda functions with X-Ray tracing
- Step Functions state machines
- API Gateway with Cognito authorizer
- CloudWatch logging and monitoring
- Point-in-time recovery for DynamoDB

### Documentation
- Architecture documentation
- Deployment guide
- User guide
- API documentation
- Contributing guidelines

### Security
- Least privilege IAM policies
- Encrypted data at rest
- TLS for data in transit
- Eligibility-based access control
- Audit logging via CloudTrail
- MFA enforcement support

## [Unreleased]

### Planned Features
- Multi-region support
- Advanced analytics dashboard
- Slack integration
- Microsoft Teams integration
- Mobile application
- ML-based anomaly detection
- Custom workflows per account
- Integration with AWS Security Hub
- Session activity logs viewer
- Bulk request creation
- Request templates
- Cost allocation tags
- Custom notification templates

### Known Issues
None at this time

## How to Report Issues

Please report issues on GitHub: [GitHub Issues](https://github.com/ekeel/AWSTEA/issues)

## Support

For support, please refer to the documentation or create an issue.
