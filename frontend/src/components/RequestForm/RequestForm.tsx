/**
 * Request creation form component
 */

import React, { useState, useEffect } from 'react';
import {
  Form,
  FormField,
  Input,
  Select,
  Textarea,
  DatePicker,
  SpaceBetween,
  Button,
  Container,
  Header,
  Alert,
} from '@cloudscape-design/components';
import { requestService, EligibilityResponse } from '../../services/requests';
import { addHours, format } from 'date-fns';

export const RequestForm: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [eligibility, setEligibility] = useState<EligibilityResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [selectedPermissionSet, setSelectedPermissionSet] = useState<string>('');
  const [startTime, setStartTime] = useState<string>(new Date().toISOString());
  const [duration, setDuration] = useState<number>(2);
  const [justification, setJustification] = useState<string>('');
  const [ticketNumber, setTicketNumber] = useState<string>('');

  // Load eligibility on mount
  useEffect(() => {
    loadEligibility();
  }, []);

  const loadEligibility = async () => {
    try {
      setLoading(true);
      const data = await requestService.getEligibility();
      setEligibility(data);
    } catch (err) {
      setError('Failed to load eligibility data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!selectedAccount || !selectedPermissionSet) {
      setError('Please select an account and permission set');
      return;
    }

    if (justification.length < 10) {
      setError('Justification must be at least 10 characters');
      return;
    }

    try {
      setLoading(true);

      const account = eligibility?.accounts.find((a) => a.id === selectedAccount);
      const permissionSet = eligibility?.permissionSets.find(
        (ps) => ps.arn === selectedPermissionSet
      );

      await requestService.createRequest({
        accountId: selectedAccount,
        accountName: account?.name || '',
        permissionSetArn: selectedPermissionSet,
        permissionSetName: permissionSet?.name || '',
        requestedStartTime: startTime,
        durationHours: duration,
        justification,
        ticketNumber: ticketNumber || undefined,
        source: 'web_app',
      });

      setSuccess('Access request created successfully!');
      
      // Reset form
      setSelectedAccount('');
      setSelectedPermissionSet('');
      setJustification('');
      setTicketNumber('');
      setDuration(2);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create request');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!eligibility) {
    return <div>Loading...</div>;
  }

  return (
    <Container header={<Header variant="h2">Request Temporary Access</Header>}>
      <form onSubmit={handleSubmit}>
        <Form>
          <SpaceBetween direction="vertical" size="l">
            {error && <Alert type="error">{error}</Alert>}
            {success && <Alert type="success">{success}</Alert>}

            <FormField label="AWS Account" description="Select the account you need access to">
              <Select
                selectedOption={
                  selectedAccount
                    ? {
                        label:
                          eligibility.accounts.find((a) => a.id === selectedAccount)?.name || '',
                        value: selectedAccount,
                      }
                    : null
                }
                onChange={({ detail }) => setSelectedAccount(detail.selectedOption.value || '')}
                options={eligibility.accounts.map((account) => ({
                  label: `${account.name} (${account.id})`,
                  value: account.id,
                }))}
                placeholder="Choose an account"
                disabled={loading}
              />
            </FormField>

            <FormField
              label="Permission Set"
              description="Select the role/permission set you need"
            >
              <Select
                selectedOption={
                  selectedPermissionSet
                    ? {
                        label:
                          eligibility.permissionSets.find((ps) => ps.arn === selectedPermissionSet)
                            ?.name || '',
                        value: selectedPermissionSet,
                      }
                    : null
                }
                onChange={({ detail }) =>
                  setSelectedPermissionSet(detail.selectedOption.value || '')
                }
                options={eligibility.permissionSets.map((ps) => ({
                  label: ps.name,
                  value: ps.arn,
                }))}
                placeholder="Choose a permission set"
                disabled={loading}
              />
            </FormField>

            <FormField
              label="Start Time"
              description="When do you need access to start? (can be scheduled for future)"
            >
              <Input
                type="datetime-local"
                value={format(new Date(startTime), "yyyy-MM-dd'T'HH:mm")}
                onChange={({ detail }) => setStartTime(new Date(detail.value).toISOString())}
                disabled={loading}
              />
            </FormField>

            <FormField
              label="Duration (hours)"
              description={`How long do you need access? (1-${eligibility.maxDurationHours} hours)`}
            >
              <Select
                selectedOption={{ label: `${duration} hours`, value: duration.toString() }}
                onChange={({ detail }) => setDuration(parseInt(detail.selectedOption.value || '2'))}
                options={Array.from(
                  { length: eligibility.maxDurationHours },
                  (_, i) => i + 1
                ).map((h) => ({
                  label: `${h} ${h === 1 ? 'hour' : 'hours'}`,
                  value: h.toString(),
                }))}
                disabled={loading}
              />
            </FormField>

            <FormField
              label="Justification"
              description="Explain why you need this access (minimum 10 characters)"
            >
              <Textarea
                value={justification}
                onChange={({ detail }) => setJustification(detail.value)}
                placeholder="I need access to troubleshoot an issue with..."
                rows={4}
                disabled={loading}
              />
            </FormField>

            <FormField
              label="Ticket Number (Optional)"
              description="Reference ticket or issue number"
            >
              <Input
                value={ticketNumber}
                onChange={({ detail }) => setTicketNumber(detail.value)}
                placeholder="JIRA-123"
                disabled={loading}
              />
            </FormField>

            <Button variant="primary" formAction="submit" loading={loading}>
              Submit Request
            </Button>
          </SpaceBetween>
        </Form>
      </form>
    </Container>
  );
};
