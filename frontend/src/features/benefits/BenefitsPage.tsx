import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  Typography,
} from '@mui/material';
import { Plus, Trash2 } from 'lucide-react';
import { BenefitsOverviewQuery } from '@/graphql/queries/benefits';
import { EnrollBenefitsMutation } from '@/graphql/mutations';
import type { BenefitsOverviewQuery as Q } from '@/graphql/generated/graphql';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusChip } from '@/components/common/StatusChip';
import { CardSkeleton, ErrorState } from '@/components/common/States';
import { FormSelect, FormTextField } from '@/components/forms/FormFields';
import { formatCurrency, formatDate, humanize } from '@/utils/format';
import { errorMessage } from '@/utils/errors';
import { toast } from '@/stores/toastStore';
import { COVERAGE, enrollmentSchema } from './enrollment';

type Plan = Q['benefitsPlans'][number];

type EnrollmentValues = z.infer<typeof enrollmentSchema>;

function EnrollDialog({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const [enroll] = useMutation(EnrollBenefitsMutation, { refetchQueries: ['BenefitsOverview'] });
  const { control, handleSubmit, formState } = useForm<EnrollmentValues>({
    resolver: zodResolver(enrollmentSchema),
    defaultValues: { coverageLevel: 'EMPLOYEE_ONLY', dependents: [] },
  });
  const dependents = useFieldArray({ control, name: 'dependents' });
  const coverage = useWatch({ control, name: 'coverageLevel' });
  const cost = plan.employeeMonthlyCost * (COVERAGE.find((c) => c.value === coverage)?.multiplier ?? 1);

  const submit = handleSubmit(async (v) => {
    try {
      await enroll({
        variables: { input: { planId: plan.id, coverageLevel: v.coverageLevel, dependents: v.dependents } },
      });
      toast.success(`Enrolled in ${plan.name}.`);
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  });

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="enroll-title">
      <DialogTitle id="enroll-title">Enroll in {plan.name}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }} component="form" id="enroll-form" onSubmit={submit} noValidate>
          <FormSelect control={control} name="coverageLevel" label="Coverage level" options={COVERAGE} />
          {coverage !== 'EMPLOYEE_ONLY' && (
            <Box>
              <Typography variant="h4" component="h3" sx={{ mb: 1 }}>
                Covered dependents
              </Typography>
              {dependents.fields.map((f, i) => (
                <Grid container spacing={1} key={f.id} sx={{ mb: 1, alignItems: 'center' }}>
                  <Grid size={{ xs: 12, sm: 4.5 }}>
                    <FormTextField control={control} name={`dependents.${i}.name`} label="Name" />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3.5 }}>
                    <FormSelect
                      control={control}
                      name={`dependents.${i}.relationship`}
                      label="Relationship"
                      options={['spouse', 'partner', 'child', 'other'].map((r) => ({
                        value: r,
                        label: humanize(r),
                      }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 5, sm: 3.5 }}>
                    <FormTextField
                      control={control}
                      name={`dependents.${i}.dateOfBirth`}
                      label="Birth date"
                      type="date"
                    />
                  </Grid>
                  <Grid size={{ xs: 1, sm: 0.5 }}>
                    <IconButton onClick={() => dependents.remove(i)} aria-label={`Remove dependent ${i + 1}`}>
                      <Trash2 size={16} />
                    </IconButton>
                  </Grid>
                </Grid>
              ))}
              <Button
                startIcon={<Plus size={16} />}
                onClick={() => dependents.append({ name: '', relationship: 'child', dateOfBirth: '' })}
              >
                Add dependent
              </Button>
            </Box>
          )}
          {formState.errors.coverageLevel && (
            <Alert severity="error">{formState.errors.coverageLevel.message}</Alert>
          )}
          <Alert severity="info" role="status">
            Estimated cost: {formatCurrency(cost)} per month (employee contribution).
          </Alert>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" form="enroll-form" variant="contained" disabled={formState.isSubmitting}>
          Enroll
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function BenefitsPage() {
  const { data, loading, error, refetch } = useQuery(BenefitsOverviewQuery);
  const [plan, setPlan] = useState<Plan | null>(null);
  if (loading && !data) return <CardSkeleton height={400} />;
  if (error && !data) return <ErrorState error={error} onRetry={() => refetch()} />;
  const window = data?.enrollmentWindow;
  const active = (data?.benefitEnrollments ?? []).filter((e) => e.status === 'ACTIVE');
  const history = (data?.benefitEnrollments ?? []).filter((e) => e.status !== 'ACTIVE');
  const total = active.reduce((sum, e) => sum + e.monthlyCost, 0);

  return (
    <>
      <PageHeader
        title="Benefits"
        subtitle="Health, dental, vision, retirement and life insurance"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Benefits' }]}
      />
      {window && (
        <Alert severity={window.open ? 'success' : 'info'} sx={{ mb: 2 }}>
          {window.open
            ? `${window.reason} is open until ${formatDate(window.end)}.`
            : `Enrollment is closed. ${window.reason}. Next open enrollment: ${formatDate(window.start)} – ${formatDate(window.end)}.`}
        </Alert>
      )}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="h3" component="h2">
              My current benefits
            </Typography>
            <Typography sx={{ fontWeight: 600 }}>{formatCurrency(total)}/month</Typography>
          </Stack>
          <TableContainer>
            <Table size="small">
              <caption
                style={{
                  captionSide: 'top',
                  textAlign: 'left',
                  padding: 0,
                  position: 'absolute',
                  clip: 'rect(0 0 0 0)',
                }}
              >
                Active benefit enrollments
              </caption>
              <TableHead>
                <TableRow>
                  <TableCell>Plan</TableCell>
                  <TableCell>Coverage</TableCell>
                  <TableCell>Dependents</TableCell>
                  <TableCell>Effective</TableCell>
                  <TableCell align="right">Monthly cost</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {active.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>
                      <strong>{e.plan.name}</strong>{' '}
                      <Chip size="small" label={humanize(e.plan.type)} sx={{ ml: 1 }} />
                    </TableCell>
                    <TableCell>{COVERAGE.find((c) => c.value === e.coverageLevel)?.label}</TableCell>
                    <TableCell>
                      {e.dependents.map((d) => `${d.name} (${d.relationship})`).join(', ') || '—'}
                    </TableCell>
                    <TableCell>{formatDate(e.effectiveDate)}</TableCell>
                    <TableCell align="right">{formatCurrency(e.monthlyCost)}</TableCell>
                  </TableRow>
                ))}
                {active.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5}>You are not enrolled in any plans.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
      <Typography variant="h2" sx={{ mb: 2 }}>
        Available plans
      </Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {(data?.benefitsPlans ?? []).map((p) => (
          <Grid key={p.id} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ flex: 1 }}>
                <Chip size="small" label={humanize(p.type)} sx={{ mb: 1 }} />
                <Typography variant="h3" component="h3">
                  {p.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  {p.provider}
                </Typography>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  {p.description}
                </Typography>
                <Typography sx={{ fontWeight: 600 }}>
                  {formatCurrency(p.employeeMonthlyCost)}/month{' '}
                  <Typography component="span" variant="body2" color="text.secondary">
                    (employer adds {formatCurrency(p.employerMonthlyCost)})
                  </Typography>
                </Typography>
                {p.ineligibilityReason && (
                  <Alert severity="warning" sx={{ mt: 1 }}>
                    {p.ineligibilityReason}
                  </Alert>
                )}
              </CardContent>
              <CardActions>
                <Button
                  variant="outlined"
                  disabled={!!p.ineligibilityReason || !window?.open}
                  onClick={() => setPlan(p)}
                  aria-label={`${active.some((e) => e.plan.id === p.id) ? 'Change coverage' : 'Enroll'}: ${p.name}`}
                >
                  {active.some((e) => e.plan.id === p.id) ? 'Change coverage' : 'Enroll'}
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>
      {history.length > 0 && (
        <Card>
          <CardContent>
            <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
              Enrollment history
            </Typography>
            {history.map((e) => (
              <Typography key={e.id} variant="body2" sx={{ py: 0.5 }}>
                {e.plan.name} · {formatDate(e.effectiveDate)} – {formatDate(e.endDate)} ·{' '}
                <StatusChip status={e.status} />
              </Typography>
            ))}
          </CardContent>
        </Card>
      )}
      {plan && <EnrollDialog plan={plan} onClose={() => setPlan(null)} />}
    </>
  );
}
