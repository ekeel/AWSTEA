/**
 * Jira ITSM integration service
 */

import axios, { AxiosInstance } from 'axios';
import { CONFIG } from './config';
import { AccessRequest } from '../types';

export class JiraService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: CONFIG.JIRA.URL,
      auth: {
        username: CONFIG.JIRA.USERNAME,
        password: CONFIG.JIRA.API_TOKEN,
      },
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Create a Jira ticket for an access request
   */
  async createAccessRequestTicket(request: AccessRequest): Promise<string> {
    try {
      const issueData = {
        fields: {
          project: {
            key: CONFIG.JIRA.PROJECT_KEY,
          },
          summary: `AWS Access Request - ${request.accountName} - ${request.userEmail}`,
          description: this.formatDescription(request),
          issuetype: {
            name: 'Task', // or configured issue type
          },
          priority: {
            name: 'Medium',
          },
          customfield_10001: request.userEmail, // Requester email (custom field)
          customfield_10002: request.accountId, // Account ID (custom field)
        },
      };

      const response = await this.client.post('/rest/api/3/issue', issueData);
      return response.data.key;
    } catch (error) {
      console.error('Error creating Jira ticket:', error);
      throw new Error('Failed to create Jira ticket');
    }
  }

  /**
   * Update Jira ticket status based on request status
   */
  async updateTicketStatus(ticketKey: string, status: string): Promise<void> {
    try {
      // Get available transitions
      const transitionsResponse = await this.client.get(
        `/rest/api/3/issue/${ticketKey}/transitions`
      );

      const transitions = transitionsResponse.data.transitions;
      const targetTransition = transitions.find(
        (t: any) => t.name.toLowerCase() === status.toLowerCase()
      );

      if (targetTransition) {
        await this.client.post(`/rest/api/3/issue/${ticketKey}/transitions`, {
          transition: {
            id: targetTransition.id,
          },
        });
      }
    } catch (error) {
      console.error('Error updating Jira ticket:', error);
    }
  }

  /**
   * Add comment to Jira ticket
   */
  async addComment(ticketKey: string, comment: string): Promise<void> {
    try {
      await this.client.post(`/rest/api/3/issue/${ticketKey}/comment`, {
        body: {
          type: 'doc',
          version: 1,
          content: [
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: comment,
                },
              ],
            },
          ],
        },
      });
    } catch (error) {
      console.error('Error adding Jira comment:', error);
    }
  }

  /**
   * Get Jira webhook for incoming requests
   * This would be called when Jira sends a webhook for access requests
   */
  async parseWebhookPayload(payload: any): Promise<Partial<AccessRequest> | null> {
    try {
      const issue = payload.issue;
      
      if (!issue) {
        return null;
      }

      return {
        userEmail: issue.fields.customfield_10001,
        accountId: issue.fields.customfield_10002,
        justification: issue.fields.description?.content?.[0]?.content?.[0]?.text || '',
        ticketNumber: issue.key,
      };
    } catch (error) {
      console.error('Error parsing Jira webhook:', error);
      return null;
    }
  }

  private formatDescription(request: AccessRequest): string {
    return `
AWS Temporary Access Request

Requester: ${request.userEmail}
Account: ${request.accountName} (${request.accountId})
Permission Set: ${request.permissionSetName}
Start Time: ${request.requestedStartTime}
Duration: ${request.durationHours} hours
Justification: ${request.justification}

This request was created automatically by the AWSTEA system.
    `.trim();
  }
}
