# AWSTEA Documentation Index

## Getting Started

### For First-Time Users
1. **[Quick Start Guide](quick-start.md)** ⚡
   - Get AWSTEA running in 30 minutes
   - Minimal configuration
   - Step-by-step commands
   - Quick troubleshooting

2. **[In-Depth Setup Guide](setup-guide.md)** 📖
   - Comprehensive explanations
   - Detailed configuration options
   - Architecture decisions
   - Production-ready setup

3. **[Deployment Reference](deployment.md)** 🚀
   - Complete deployment documentation
   - Infrastructure components
   - Post-deployment tasks
   - Maintenance procedures

## User Documentation

### For End Users (Requesters)
- **[User Guide](user-guide.md)** 👤
  - How to request access
  - Understanding eligibility
  - Using your access
  - Best practices
  - FAQ

### For Approvers
- **[User Guide - Approval Process](user-guide.md#approval-process-for-approvers)** ✅
  - Reviewing requests
  - Approval criteria
  - Approval workflow

## Technical Documentation

### System Architecture
- **[Architecture Overview](architecture.md)** 🏗️
  - Component diagram
  - Data flow
  - Technology stack
  - Design decisions
  - Scalability considerations

### Configuration

#### Policy Management
- **[Creating Eligibility Policies](setup-guide.md#policy-management)** 📋
  - User-based policies
  - Group-based policies
  - Account and permission set mapping
  - Duration limits

- **[Approval Policies](setup-guide.md#approval-policies)** ✓
  - Account-level approvals
  - OU-level approvals
  - Approver groups

#### System Settings
- **[Configuration Options](setup-guide.md#environment-setup)** ⚙️
  - Request sources (Web, Jira)
  - Duration limits
  - Notification settings
  - Jira integration

### Integration Guides

#### Jira ITSM Integration
- **[Jira Setup](setup-guide.md#jira-integration)** 🎫
  - API configuration
  - Webhook setup
  - Custom fields
  - Testing integration

#### IAM Identity Center
- **[IAM Identity Center Configuration](setup-guide.md#iam-identity-center-configuration)** 🔐
  - SAML application setup
  - User/group synchronization
  - Permission sets
  - Google IdP integration

## Operations

### Monitoring
- **[Monitoring and Logging](setup-guide.md#monitoring-and-logging)** 📊
  - CloudWatch dashboards
  - Log analysis
  - Metrics and alarms
  - X-Ray tracing

### Security
- **[Security Hardening](setup-guide.md#security-hardening)** 🔒
  - IAM policies
  - MFA enforcement
  - Audit logging
  - Secrets management
  - Compliance considerations

### Troubleshooting
- **[Quick Start Troubleshooting](quick-start.md#troubleshooting)** 🔧
  - Common issues
  - Quick fixes
  
- **[In-Depth Troubleshooting](setup-guide.md#troubleshooting)** 🔍
  - Detailed diagnostics
  - Log analysis
  - Performance issues
  - Integration problems

## Reference

### API Documentation
- **Backend API Endpoints**
  - `POST /requests` - Create access request
  - `GET /requests` - List user's requests
  - `GET /requests/{id}` - Get request details
  - `POST /requests/approve` - Approve/reject request
  - `POST /requests/{id}/revoke` - Revoke active access
  - `GET /eligibility` - Get user's eligibility

### Database Schema
- **DynamoDB Tables**
  - Requests table structure
  - Eligibility table structure
  - Approvals table structure
  - Settings table structure

### Infrastructure as Code
- **Terraform Modules**
  - DynamoDB module
  - Lambda module
  - Step Functions module
  - API Gateway module

## Development

### Contributing
- **[Contributing Guidelines](../CONTRIBUTING.md)** 🤝
  - Code style
  - Pull request process
  - Testing requirements
  - Documentation updates

### Project Structure
- **[Project Overview](../PROJECT-SUMMARY.md)** 📁
  - Directory structure
  - Component overview
  - Technology choices

### Changelog
- **[Version History](../CHANGELOG.md)** 📝
  - Release notes
  - Breaking changes
  - New features

## Examples

### Policy Examples
Located in `/examples` directory:
- `eligibility-policy-user.json` - User-based policy
- `eligibility-policy-group.json` - Group-based policy
- `approval-policy.json` - Account approval policy

### Scripts
Located in `/scripts` directory:
- `build-backend.sh` - Build Lambda packages
- `deploy.sh` - Automated deployment

## Quick Links

### AWS Console Links
- [IAM Identity Center](https://console.aws.amazon.com/singlesignon)
- [DynamoDB Tables](https://console.aws.amazon.com/dynamodbv2)
- [Lambda Functions](https://console.aws.amazon.com/lambda)
- [CloudWatch Logs](https://console.aws.amazon.com/cloudwatch/home#logsV2:log-groups)
- [Step Functions](https://console.aws.amazon.com/states)

### External Resources
- [AWS IAM Identity Center Documentation](https://docs.aws.amazon.com/singlesignon/)
- [AWS TEAM Reference Project](https://github.com/aws-samples/iam-identity-center-team)
- [AWS AFT Documentation](https://docs.aws.amazon.com/controltower/latest/userguide/aft-overview.html)

## Support

### Getting Help
1. Check the relevant documentation section above
2. Review troubleshooting guides
3. Search [GitHub Issues](https://github.com/ekeel/AWSTEA/issues)
4. Open a new issue if needed

### Reporting Issues
- [GitHub Issues](https://github.com/ekeel/AWSTEA/issues)
- Include: version, error messages, logs, steps to reproduce

### Community
- Discussions on GitHub
- Contribution guidelines
- Code of conduct

---

## Documentation by User Type

### 👨‍💼 Business Stakeholders
- [README](../README.md) - Project overview
- [Architecture](architecture.md) - High-level design
- [User Guide](user-guide.md) - How users interact

### 👨‍💻 Developers
- [Setup Guide](setup-guide.md) - Detailed setup
- [Architecture](architecture.md) - Technical details
- [Contributing](../CONTRIBUTING.md) - Development workflow
- [Project Summary](../PROJECT-SUMMARY.md) - Code structure

### ⚙️ DevOps/SREs
- [Deployment Reference](deployment.md) - Production deployment
- [Monitoring](setup-guide.md#monitoring-and-logging) - Operations
- [Troubleshooting](setup-guide.md#troubleshooting) - Issue resolution
- [Security Hardening](setup-guide.md#security-hardening) - Security

### 👤 End Users
- [User Guide](user-guide.md) - Using AWSTEA
- [Quick Start](quick-start.md) - Getting access

### ✅ Approvers
- [User Guide - Approval Section](user-guide.md#approval-process-for-approvers)
- [Quick Reference](user-guide.md#approval-criteria)

---

**Last Updated:** January 14, 2026
**Documentation Version:** 1.0.0
