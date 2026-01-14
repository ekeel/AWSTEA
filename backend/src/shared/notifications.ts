/**
 * Notification service for email/SNS notifications
 */

import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { CONFIG } from './config';
import { AccessRequest, RequestStatus } from '../types';

const snsClient = new SNSClient({ region: CONFIG.AWS.REGION });
const sesClient = new SESClient({ region: CONFIG.AWS.REGION });

export class NotificationService {
  /**
   * Send email notification via SES
   */
  async sendEmail(to: string[], subject: string, body: string, cc?: string[]): Promise<void> {
    try {
      const command = new SendEmailCommand({
        Source: CONFIG.NOTIFICATIONS.SES_SOURCE_EMAIL,
        Destination: {
          ToAddresses: to,
          CcAddresses: cc,
        },
        Message: {
          Subject: {
            Data: subject,
          },
          Body: {
            Html: {
              Data: body,
            },
          },
        },
      });

      await sesClient.send(command);
      console.log('Email sent successfully');
    } catch (error) {
      console.error('Error sending email:', error);
    }
  }

  /**
   * Send SNS notification
   */
  async sendSNSNotification(message: string, subject: string): Promise<void> {
    if (!CONFIG.NOTIFICATIONS.SNS_TOPIC_ARN) {
      console.log('SNS topic not configured, skipping notification');
      return;
    }

    try {
      const command = new PublishCommand({
        TopicArn: CONFIG.NOTIFICATIONS.SNS_TOPIC_ARN,
        Message: message,
        Subject: subject,
      });

      await snsClient.send(command);
      console.log('SNS notification sent successfully');
    } catch (error) {
      console.error('Error sending SNS notification:', error);
    }
  }

  /**
   * Send notification based on request status
   */
  async notifyRequestStatusChange(
    request: AccessRequest,
    approvers: string[] = []
  ): Promise<void> {
    const { status, userEmail, accountName, accountId, permissionSetName, durationHours } =
      request;

    let subject = '';
    let body = '';
    let recipients: string[] = [userEmail];
    let cc: string[] = [];

    switch (status) {
      case RequestStatus.PENDING:
        subject = `AWS Access Request Pending - ${accountName}`;
        body = this.formatPendingEmail(request);
        recipients = approvers;
        cc = [userEmail];
        break;

      case RequestStatus.APPROVED:
        subject = `AWS Access Request Approved - ${accountName}`;
        body = this.formatApprovedEmail(request);
        cc = approvers;
        break;

      case RequestStatus.REJECTED:
        subject = `AWS Access Request Rejected - ${accountName}`;
        body = this.formatRejectedEmail(request);
        cc = approvers;
        break;

      case RequestStatus.SCHEDULED:
        subject = `AWS Access Scheduled - ${accountName}`;
        body = this.formatScheduledEmail(request);
        break;

      case RequestStatus.ACTIVE:
        subject = `AWS Access Session Started - ${accountName}`;
        body = this.formatActiveEmail(request);
        cc = approvers;
        break;

      case RequestStatus.EXPIRED:
      case RequestStatus.REVOKED:
        subject = `AWS Access Session Ended - ${accountName}`;
        body = this.formatEndedEmail(request);
        cc = approvers;
        break;

      case RequestStatus.ERROR:
        subject = `AWS Access Request Error - ${accountName}`;
        body = this.formatErrorEmail(request);
        recipients = [CONFIG.NOTIFICATIONS.SES_SOURCE_EMAIL];
        cc = [...approvers, userEmail];
        break;
    }

    if (subject && body) {
      await this.sendEmail(recipients, subject, body, cc);
      
      // Also send SNS notification for audit trail
      await this.sendSNSNotification(
        JSON.stringify({ request, status }),
        `AWSTEA: ${status.toUpperCase()} - ${userEmail} - ${accountName}`
      );
    }
  }

  private formatPendingEmail(request: AccessRequest): string {
    return `
      <html>
        <body>
          <h2>AWS Access Request Pending Approval</h2>
          <p>A new AWS access request requires your approval.</p>
          <p><strong>Details:</strong></p>
          <ul>
            <li><strong>Requester:</strong> ${request.userEmail}</li>
            <li><strong>Account:</strong> ${request.accountName} (${request.accountId})</li>
            <li><strong>Permission Set:</strong> ${request.permissionSetName}</li>
            <li><strong>Start Time:</strong> ${new Date(request.requestedStartTime).toLocaleString()}</li>
            <li><strong>Duration:</strong> ${request.durationHours} hours</li>
            <li><strong>Justification:</strong> ${request.justification}</li>
            ${request.ticketNumber ? `<li><strong>Ticket:</strong> ${request.ticketNumber}</li>` : ''}
          </ul>
          <p>Please review and approve/reject this request in the AWSTEA portal.</p>
        </body>
      </html>
    `;
  }

  private formatApprovedEmail(request: AccessRequest): string {
    return `
      <html>
        <body>
          <h2>AWS Access Request Approved</h2>
          <p>Your AWS access request has been approved by ${request.approverEmail || 'an approver'}.</p>
          <p>Access will be activated at the scheduled start time: ${new Date(request.requestedStartTime).toLocaleString()}</p>
          <p><strong>Details:</strong></p>
          <ul>
            <li><strong>Account:</strong> ${request.accountName} (${request.accountId})</li>
            <li><strong>Permission Set:</strong> ${request.permissionSetName}</li>
            <li><strong>Duration:</strong> ${request.durationHours} hours</li>
          </ul>
        </body>
      </html>
    `;
  }

  private formatRejectedEmail(request: AccessRequest): string {
    return `
      <html>
        <body>
          <h2>AWS Access Request Rejected</h2>
          <p>Your AWS access request has been rejected.</p>
          <p><strong>Details:</strong></p>
          <ul>
            <li><strong>Account:</strong> ${request.accountName} (${request.accountId})</li>
            <li><strong>Permission Set:</strong> ${request.permissionSetName}</li>
          </ul>
          <p>Please contact your administrator if you have questions.</p>
        </body>
      </html>
    `;
  }

  private formatScheduledEmail(request: AccessRequest): string {
    return `
      <html>
        <body>
          <h2>AWS Access Scheduled</h2>
          <p>Your AWS access request has been scheduled.</p>
          <p>Access will be activated at: ${new Date(request.requestedStartTime).toLocaleString()}</p>
          <p><strong>Details:</strong></p>
          <ul>
            <li><strong>Account:</strong> ${request.accountName} (${request.accountId})</li>
            <li><strong>Permission Set:</strong> ${request.permissionSetName}</li>
            <li><strong>Duration:</strong> ${request.durationHours} hours</li>
          </ul>
        </body>
      </html>
    `;
  }

  private formatActiveEmail(request: AccessRequest): string {
    return `
      <html>
        <body>
          <h2>AWS Access Session Started</h2>
          <p>Your AWS access session has started.</p>
          <p>You can now access the AWS console through the AWS Access Portal.</p>
          <p><strong>Details:</strong></p>
          <ul>
            <li><strong>Account:</strong> ${request.accountName} (${request.accountId})</li>
            <li><strong>Permission Set:</strong> ${request.permissionSetName}</li>
            <li><strong>Session End:</strong> ${new Date(Date.parse(request.requestedStartTime) + request.durationHours * 3600000).toLocaleString()}</li>
          </ul>
          <p><strong>Note:</strong> Active sessions may remain valid for up to 1 hour after access ends based on IAM session duration.</p>
        </body>
      </html>
    `;
  }

  private formatEndedEmail(request: AccessRequest): string {
    return `
      <html>
        <body>
          <h2>AWS Access Session Ended</h2>
          <p>Your AWS access session has ended.</p>
          <p><strong>Details:</strong></p>
          <ul>
            <li><strong>Account:</strong> ${request.accountName} (${request.accountId})</li>
            <li><strong>Permission Set:</strong> ${request.permissionSetName}</li>
            <li><strong>Started:</strong> ${request.startedAt ? new Date(request.startedAt).toLocaleString() : 'N/A'}</li>
            <li><strong>Ended:</strong> ${request.endedAt ? new Date(request.endedAt).toLocaleString() : 'N/A'}</li>
          </ul>
          <p>You can view session activity logs in the AWSTEA portal.</p>
        </body>
      </html>
    `;
  }

  private formatErrorEmail(request: AccessRequest): string {
    return `
      <html>
        <body>
          <h2>AWS Access Request Error</h2>
          <p>An error occurred while processing an AWS access request.</p>
          <p><strong>Details:</strong></p>
          <ul>
            <li><strong>Request ID:</strong> ${request.id}</li>
            <li><strong>Requester:</strong> ${request.userEmail}</li>
            <li><strong>Account:</strong> ${request.accountName} (${request.accountId})</li>
            <li><strong>Status:</strong> ${request.status}</li>
          </ul>
          <p>Please check the system logs for more details.</p>
        </body>
      </html>
    `;
  }
}
