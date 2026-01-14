/**
 * Requests list component
 */

import React, { useState, useEffect } from 'react';
import {
  Table,
  Box,
  SpaceBetween,
  Button,
  Header,
  Badge,
  StatusIndicator,
} from '@cloudscape-design/components';
import { requestService, AccessRequest } from '../../services/requests';
import { format } from 'date-fns';

const getStatusBadge = (status: string) => {
  const statusConfig: Record<string, { color: string; label: string }> = {
    pending: { color: 'blue', label: 'Pending Approval' },
    approved: { color: 'green', label: 'Approved' },
    rejected: { color: 'red', label: 'Rejected' },
    scheduled: { color: 'blue', label: 'Scheduled' },
    active: { color: 'green', label: 'Active' },
    expired: { color: 'grey', label: 'Expired' },
    revoked: { color: 'grey', label: 'Revoked' },
    error: { color: 'red', label: 'Error' },
  };

  const config = statusConfig[status] || { color: 'grey', label: status };
  
  return <Badge color={config.color}>{config.label}</Badge>;
};

export const RequestsList: React.FC = () => {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedItems, setSelectedItems] = useState<AccessRequest[]>([]);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const data = await requestService.listRequests();
      setRequests(data);
    } catch (error) {
      console.error('Failed to load requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (requestId: string) => {
    if (confirm('Are you sure you want to revoke this access?')) {
      try {
        await requestService.revokeAccess(requestId);
        await loadRequests();
      } catch (error) {
        console.error('Failed to revoke access:', error);
      }
    }
  };

  return (
    <Table
      columnDefinitions={[
        {
          id: 'account',
          header: 'Account',
          cell: (item) => `${item.accountName} (${item.accountId})`,
          sortingField: 'accountName',
        },
        {
          id: 'permissionSet',
          header: 'Permission Set',
          cell: (item) => item.permissionSetName,
          sortingField: 'permissionSetName',
        },
        {
          id: 'status',
          header: 'Status',
          cell: (item) => getStatusBadge(item.status),
          sortingField: 'status',
        },
        {
          id: 'startTime',
          header: 'Start Time',
          cell: (item) => format(new Date(item.requestedStartTime), 'MMM dd, yyyy HH:mm'),
          sortingField: 'requestedStartTime',
        },
        {
          id: 'duration',
          header: 'Duration',
          cell: (item) => `${item.durationHours}h`,
        },
        {
          id: 'createdAt',
          header: 'Requested At',
          cell: (item) => format(new Date(item.createdAt), 'MMM dd, yyyy HH:mm'),
          sortingField: 'createdAt',
        },
        {
          id: 'actions',
          header: 'Actions',
          cell: (item) => (
            <SpaceBetween direction="horizontal" size="xs">
              {item.status === 'active' && (
                <Button onClick={() => handleRevoke(item.id)} variant="normal">
                  Revoke
                </Button>
              )}
            </SpaceBetween>
          ),
        },
      ]}
      items={requests}
      loading={loading}
      loadingText="Loading requests"
      selectionType="multi"
      selectedItems={selectedItems}
      onSelectionChange={({ detail }) => setSelectedItems(detail.selectedItems)}
      header={
        <Header
          variant="h2"
          actions={
            <Button iconName="refresh" onClick={loadRequests} loading={loading}>
              Refresh
            </Button>
          }
        >
          My Access Requests
        </Header>
      }
      empty={
        <Box textAlign="center" color="inherit">
          <b>No requests</b>
          <Box padding={{ bottom: 's' }} variant="p" color="inherit">
            You haven't made any access requests yet.
          </Box>
        </Box>
      }
    />
  );
};
