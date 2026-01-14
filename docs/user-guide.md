# AWSTEA User Guide

## Overview

AWSTEA (AWS Temporary Elevated Access) allows you to request time-bound elevated access to AWS accounts through an automated, approval-based workflow.

## Getting Started

### Logging In

1. Navigate to the AWS Access Portal
2. Sign in with your Google account
3. Click on the AWSTEA application tile

### Understanding Eligibility

You can only request access to:
- **Accounts** where you currently have readonly access
- **Permission sets** defined in your eligibility policy
- **Duration** up to the maximum allowed by your policy (typically 1-4 hours)

## Creating an Access Request

### Step 1: Access the Request Form

1. From the AWSTEA dashboard, click "New Request"
2. The request form will load your eligible accounts and permission sets

### Step 2: Fill Out the Request

**Required Fields:**
- **AWS Account**: Select from accounts where you have readonly access
- **Permission Set**: Choose the role/permissions you need
- **Start Time**: When you need access (can be immediate or scheduled for future)
- **Duration**: How long you need access (1-4 hours)
- **Justification**: Explain why you need this access (minimum 10 characters)

**Optional Fields:**
- **Ticket Number**: Reference to Jira ticket or issue number

### Step 3: Submit the Request

1. Review your request details
2. Click "Submit Request"
3. You'll receive a confirmation email

### What Happens Next?

**If Approval is Required:**
1. Designated approvers receive an email notification
2. Your request status shows as "Pending Approval"
3. Approvers review and approve/reject your request
4. You receive an email with the decision

**If No Approval Required:**
1. Your request is automatically scheduled
2. Status shows as "Scheduled"
3. Access is granted at the specified start time

## Viewing Your Requests

### Request Dashboard

Access the "My Requests" page to see:
- All your access requests (past and present)
- Current status of each request
- Request details and history

### Request Statuses

- **Pending Approval**: Waiting for approver action
- **Approved**: Approved and scheduled for activation
- **Scheduled**: Will activate at the specified time
- **Active**: Currently active - you can access the account
- **Expired**: Time window has ended
- **Revoked**: Manually revoked before expiration
- **Rejected**: Request was denied

## Using Your Access

### When Access is Active

1. Log into the AWS Access Portal
2. You'll see the elevated permission set for the account
3. Click to access the AWS Console or CLI credentials
4. Perform your work within the approved time window

### Important Notes

- Sessions initiated just before access ends may remain active for up to 1 hour (based on IAM session duration)
- All actions are logged and auditable
- Access is automatically revoked when the time window expires

## Revoking Access Early

If you finish your work early:

1. Go to "My Requests"
2. Find the active request
3. Click "Revoke"
4. Confirm the revocation

This immediately removes your elevated access.

## Best Practices

### When to Request Access

✅ **DO:**
- Request access only when you actually need it
- Use the minimum duration necessary
- Provide clear, specific justification
- Schedule access in advance when possible
- Revoke access when finished early

❌ **DON'T:**
- Request "just in case" access
- Use maximum duration by default
- Provide vague justifications
- Share credentials or access with others

### Security Tips

1. **Least Privilege**: Request only the permission set you need for the task
2. **Short Duration**: Use 1-2 hours unless you know you need more
3. **MFA**: Ensure MFA is enabled on your AWS Access Portal account
4. **Document**: Reference ticket numbers for audit purposes

### Justification Guidelines

Good justifications include:
- "Need to investigate CloudWatch alarms for application ABC in production"
- "Deploy hotfix for critical bug in service XYZ (JIRA-123)"
- "Perform monthly database maintenance on RDS cluster"

Poor justifications:
- "Need access"
- "Testing"
- "Regular work"

## Approval Process (for Approvers)

### Reviewing Requests

1. Receive email notification of pending request
2. Log into AWSTEA
3. Navigate to "Pending Approvals"
4. Review request details:
   - Requester
   - Account and permission set
   - Duration and timing
   - Justification
   - Ticket reference

### Approving or Rejecting

**To Approve:**
1. Verify the request is legitimate and necessary
2. Check the justification is adequate
3. Click "Approve"
4. Optionally add a comment

**To Reject:**
1. If the request doesn't meet criteria
2. Click "Reject"
3. Add a comment explaining why (optional but recommended)

### Approval Criteria

Consider:
- Is the justification clear and valid?
- Does the requester need this level of access?
- Is the duration appropriate?
- Is there a valid business need?
- Are there any security concerns?

## Troubleshooting

### Can't See Any Accounts

**Possible Causes:**
- You don't have readonly access to any accounts
- Eligibility policies haven't been configured for your user/group

**Solution:**
Contact your administrator to verify:
1. You have readonly permission sets assigned
2. Eligibility policies include your user or groups

### Request Stuck in "Pending"

**Possible Causes:**
- No approvers are configured for the account
- Approvers haven't reviewed the request yet

**Solution:**
- Check with approvers via email or Slack
- Contact administrator if no approvers are configured

### Access Not Working After Approval

**Possible Causes:**
- Scheduled start time hasn't arrived yet
- Access has already expired
- There was an error in the grant workflow

**Solution:**
1. Check the start time on your request
2. Verify current status in dashboard
3. Check your email for error notifications
4. Contact administrator if status shows "Error"

### Not Receiving Email Notifications

**Possible Causes:**
- Email address not correct in Identity Center
- Notifications going to spam
- SES configuration issue

**Solution:**
1. Check your email address in AWS Access Portal
2. Check spam/junk folders
3. Add noreply@awstea to your safe senders
4. Contact administrator if issue persists

## Frequently Asked Questions

### How far in advance can I schedule access?

You can schedule access up to 30 days in advance (configurable by administrator).

### Can I extend my access after it's granted?

No. If you need more time, you must submit a new request. Plan your work accordingly.

### What happens if I have an active session when access expires?

Active AWS console sessions may remain valid for up to 1 hour after your access expires, based on the IAM session duration. CLI credentials will stop working when access is revoked.

### Can I request access to multiple accounts at once?

No. You must submit separate requests for each account.

### Who can see my requests?

- You can see all your requests
- Approvers can see pending requests they need to approve
- Administrators can see all requests for audit purposes

### Are my actions tracked when I have elevated access?

Yes. All actions are logged in CloudTrail and can be audited. This is for security and compliance purposes.

### What if I need regular access to an account?

If you frequently need elevated access to an account, contact your administrator about permanently assigning the appropriate permission set.

## Getting Help

### Support Resources

1. **Documentation**: Review this guide and architecture docs
2. **Administrator**: Contact your AWS administrator or cloud team
3. **Slack/Teams**: Post in your organization's AWS support channel

### Reporting Issues

If you encounter a problem:
1. Note the request ID from your dashboard
2. Take screenshots if applicable
3. Include any error messages
4. Contact your administrator with these details

## Additional Resources

- [AWS IAM Identity Center Documentation](https://docs.aws.amazon.com/singlesignon/)
- [AWS Access Portal User Guide](https://docs.aws.amazon.com/singlesignon/latest/userguide/user-portal.html)
- Your organization's AWS policies and procedures
