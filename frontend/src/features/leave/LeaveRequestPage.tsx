import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery } from '@apollo/client';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import { Send } from 'lucide-react';
import { HolidaysQuery, LeaveOverviewQuery } from '@/graphql/queries/leave';
import { CreateLeaveRequestMutation } from '@/graphql/mutations';
import { PageHeader } from '@/components/common/PageHeader';
import { FormSelect, FormTextField } from '@/components/forms/FormFields';
import { errorMessage, fieldErrors } from '@/utils/errors';
import { formatDate, toIsoDate } from '@/utils/format';
import { toast } from '@/stores/toastStore';
import { countWorkingDays, LEAVE_TYPES } from './leaveUtils';
import { leaveRequestSchema, type LeaveRequestValues } from './leaveSchema';

export default function LeaveRequestPage() {
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const { control, handleSubmit, setError, formState } = useForm<LeaveRequestValues>({
    resolver: zodResolver(leaveRequestSchema),
    defaultValues: { leaveType: 'ANNUAL', startDate: '', endDate: '', reason: '' },
  });
  const [leaveType, startDate, endDate] = useWatch({ control, name: ['leaveType', 'startDate', 'endDate'] });
  const year = Number((startDate || toIsoDate(new Date())).slice(0, 4));
  const balances = useQuery(LeaveOverviewQuery, { variables: { year, limit: 1 } });
  const holidays = useQuery(HolidaysQuery, { variables: { year } });
  const [create] = useMutation(CreateLeaveRequestMutation, {
    refetchQueries: ['LeaveOverview', 'Dashboard', 'ApprovalInbox'],
  });

  const days = useMemo(
    () =>
      countWorkingDays(
        startDate,
        endDate,
        (holidays.data?.holidays ?? []).map((h) => h.date),
      ),
    [startDate, endDate, holidays.data],
  );
  const balance = balances.data?.leaveBalance.find((b) => b.leaveType === leaveType);
  const insufficient = !!balance && days > balance.available;
  const holidaysInRange = (holidays.data?.holidays ?? []).filter(
    (h) => startDate && endDate && h.date >= startDate && h.date <= endDate,
  );

  const onSubmit = async (values: LeaveRequestValues) => {
    setFormError(null);
    try {
      const result = await create({ variables: { input: values } });
      toast.success(result.data?.createLeaveRequest.message ?? 'Leave request submitted.');
      navigate('/leave');
    } catch (e) {
      Object.entries(fieldErrors(e)).forEach(([field, message]) => {
        if (['leaveType', 'startDate', 'endDate', 'reason'].includes(field)) {
          setError(field as keyof LeaveRequestValues, { message });
        }
      });
      setFormError(errorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Request leave"
        breadcrumbs={[{ label: 'Leave', to: '/leave' }, { label: 'New request' }]}
      />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card component="form" onSubmit={handleSubmit(onSubmit)} noValidate aria-label="Leave request">
            <CardContent>
              <Stack spacing={2}>
                {formError && <Alert severity="error">{formError}</Alert>}
                <FormSelect
                  control={control}
                  name="leaveType"
                  label="Leave type"
                  required
                  options={LEAVE_TYPES.map((t) => ({ value: t.value, label: t.label }))}
                />
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormTextField
                      control={control}
                      name="startDate"
                      label="Start date"
                      type="date"
                      required
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormTextField
                      control={control}
                      name="endDate"
                      label="End date"
                      type="date"
                      required
                      slotProps={{ htmlInput: { min: startDate || undefined } }}
                    />
                  </Grid>
                </Grid>
                <FormTextField
                  control={control}
                  name="reason"
                  label="Reason (optional)"
                  multiline
                  minRows={3}
                />
                <Box role="status" aria-live="polite">
                  {days > 0 && (
                    <Alert severity={insufficient ? 'warning' : 'info'}>
                      {days} working day{days === 1 ? '' : 's'} requested
                      {holidaysInRange.length > 0 &&
                        ` (excluding ${holidaysInRange.map((h) => h.name).join(', ')})`}
                      .{insufficient && ` You only have ${balance?.available} day(s) available.`}
                    </Alert>
                  )}
                </Box>
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                  <Button onClick={() => navigate('/leave')}>Cancel</Button>
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={<Send size={18} />}
                    disabled={formState.isSubmitting}
                  >
                    {formState.isSubmitting ? 'Submitting…' : 'Submit request'}
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
                Balances {year}
              </Typography>
              {balances.data?.leaveBalance.map((b) => (
                <Stack
                  key={b.id}
                  direction="row"
                  sx={{ justifyContent: 'space-between', py: 0.75, borderBottom: 1, borderColor: 'divider' }}
                >
                  <Typography variant="body2">
                    {LEAVE_TYPES.find((t) => t.value === b.leaveType)?.label}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {b.available} days
                  </Typography>
                </Stack>
              ))}
              <Typography variant="h4" component="h3" sx={{ mt: 2, mb: 1 }}>
                Company holidays
              </Typography>
              {(holidays.data?.holidays ?? []).map((h) => (
                <Typography key={h.date} variant="body2" color="text.secondary">
                  {formatDate(h.date)} – {h.name}
                </Typography>
              ))}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
}
