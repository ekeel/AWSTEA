/**
 * AWS IAM Identity Center service utilities
 */

import {
  SSOAdminClient,
  CreateAccountAssignmentCommand,
  DeleteAccountAssignmentCommand,
  ListPermissionSetsCommand,
  DescribePermissionSetCommand,
  ListAccountAssignmentsCommand,
} from '@aws-sdk/client-sso-admin';
import {
  IdentitystoreClient,
  GetUserIdCommand,
  GetGroupIdCommand,
  ListGroupMembershipsCommand,
  DescribeUserCommand,
  DescribeGroupCommand,
} from '@aws-sdk/client-identitystore';
import { CONFIG } from './config';
import { PermissionSetAssignment, IdentityCenterUser } from '../types';

const ssoAdminClient = new SSOAdminClient({ region: CONFIG.AWS.REGION });
const identityStoreClient = new IdentitystoreClient({ region: CONFIG.AWS.REGION });

export class IdentityCenterService {
  /**
   * Get user information from Identity Center
   */
  async getUser(email: string): Promise<IdentityCenterUser | null> {
    try {
      const userIdCommand = new GetUserIdCommand({
        IdentityStoreId: CONFIG.IAM_IDENTITY_CENTER.IDENTITY_STORE_ID,
        AlternateIdentifier: {
          UniqueAttribute: {
            AttributePath: 'emails.value',
            AttributeValue: email,
          },
        },
      });

      const userIdResponse = await identityStoreClient.send(userIdCommand);
      const userId = userIdResponse.UserId;

      if (!userId) {
        return null;
      }

      const userCommand = new DescribeUserCommand({
        IdentityStoreId: CONFIG.IAM_IDENTITY_CENTER.IDENTITY_STORE_ID,
        UserId: userId,
      });

      const userResponse = await identityStoreClient.send(userCommand);

      // Get user's group memberships
      const groupMemberships = await this.getUserGroupMemberships(userId);

      return {
        userId,
        userName: userResponse.UserName || '',
        displayName: userResponse.DisplayName || '',
        email: userResponse.Emails?.[0]?.Value || email,
        groupIds: groupMemberships,
      };
    } catch (error) {
      console.error('Error getting user:', error);
      return null;
    }
  }

  /**
   * Get user's group memberships
   */
  async getUserGroupMemberships(userId: string): Promise<string[]> {
    try {
      const command = new ListGroupMembershipsCommand({
        IdentityStoreId: CONFIG.IAM_IDENTITY_CENTER.IDENTITY_STORE_ID,
        MemberId: {
          UserId: userId,
        },
      });

      const response = await identityStoreClient.send(command);
      return response.GroupMemberships?.map((gm) => gm.GroupId || '').filter(Boolean) || [];
    } catch (error) {
      console.error('Error getting group memberships:', error);
      return [];
    }
  }

  /**
   * List all permission sets
   */
  async listPermissionSets(): Promise<Array<{ arn: string; name: string; duration: string }>> {
    try {
      const command = new ListPermissionSetsCommand({
        InstanceArn: CONFIG.IAM_IDENTITY_CENTER.INSTANCE_ARN,
      });

      const response = await ssoAdminClient.send(command);
      const permissionSets = response.PermissionSets || [];

      const details = await Promise.all(
        permissionSets.map(async (arn) => {
          const describeCommand = new DescribePermissionSetCommand({
            InstanceArn: CONFIG.IAM_IDENTITY_CENTER.INSTANCE_ARN,
            PermissionSetArn: arn,
          });

          const describeResponse = await ssoAdminClient.send(describeCommand);
          return {
            arn,
            name: describeResponse.PermissionSet?.Name || '',
            duration: describeResponse.PermissionSet?.SessionDuration || 'PT1H',
          };
        })
      );

      return details;
    } catch (error) {
      console.error('Error listing permission sets:', error);
      return [];
    }
  }

  /**
   * Get user's current account assignments (to check readonly access)
   */
  async getUserAccountAssignments(userId: string, accountId: string): Promise<string[]> {
    try {
      const permissionSets = await this.listPermissionSets();
      const assignments: string[] = [];

      for (const ps of permissionSets) {
        const command = new ListAccountAssignmentsCommand({
          InstanceArn: CONFIG.IAM_IDENTITY_CENTER.INSTANCE_ARN,
          AccountId: accountId,
          PermissionSetArn: ps.arn,
        });

        const response = await ssoAdminClient.send(command);
        const userAssignment = response.AccountAssignments?.find(
          (a) => a.PrincipalId === userId && a.PrincipalType === 'USER'
        );

        if (userAssignment) {
          assignments.push(ps.arn);
        }
      }

      return assignments;
    } catch (error) {
      console.error('Error getting user account assignments:', error);
      return [];
    }
  }

  /**
   * Create temporary permission set assignment
   */
  async createAccountAssignment(assignment: PermissionSetAssignment): Promise<boolean> {
    try {
      const command = new CreateAccountAssignmentCommand({
        InstanceArn: CONFIG.IAM_IDENTITY_CENTER.INSTANCE_ARN,
        TargetId: assignment.accountId,
        TargetType: 'AWS_ACCOUNT',
        PermissionSetArn: assignment.permissionSetArn,
        PrincipalType: assignment.principalType,
        PrincipalId: assignment.principalId,
      });

      const response = await ssoAdminClient.send(command);
      console.log('Account assignment created:', response.AccountAssignmentCreationStatus);
      return response.AccountAssignmentCreationStatus?.Status === 'IN_PROGRESS';
    } catch (error) {
      console.error('Error creating account assignment:', error);
      return false;
    }
  }

  /**
   * Delete permission set assignment (revoke access)
   */
  async deleteAccountAssignment(assignment: PermissionSetAssignment): Promise<boolean> {
    try {
      const command = new DeleteAccountAssignmentCommand({
        InstanceArn: CONFIG.IAM_IDENTITY_CENTER.INSTANCE_ARN,
        TargetId: assignment.accountId,
        TargetType: 'AWS_ACCOUNT',
        PermissionSetArn: assignment.permissionSetArn,
        PrincipalType: assignment.principalType,
        PrincipalId: assignment.principalId,
      });

      const response = await ssoAdminClient.send(command);
      console.log('Account assignment deleted:', response.AccountAssignmentDeletionStatus);
      return response.AccountAssignmentDeletionStatus?.Status === 'IN_PROGRESS';
    } catch (error) {
      console.error('Error deleting account assignment:', error);
      return false;
    }
  }
}
