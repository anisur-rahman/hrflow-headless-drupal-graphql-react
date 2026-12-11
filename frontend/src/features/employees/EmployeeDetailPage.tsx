import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery } from '@apollo/client';
import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Link,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { Lock, Pencil, UserMinus, UserPlus } from 'lucide-react';
import { EmployeeQuery } from '@/graphql/queries/employees';
import { DeactivateEmployeeMutation, StartOnboardingMutation } from '@/graphql/mutations';
import { PageHeader } from '@/components/common/PageHeader';
import { PersonAvatar } from '@/components/common/PersonAvatar';
import { StatusChip } from '@/components/common/StatusChip';
import { CardSkeleton, EmptyState, ErrorState } from '@/components/common/States';
import { Can } from '@/features/auth/Can';
import { formatCurrency, formatDate, humanize, toIsoDate } from '@/utils/format';
import { errorMessage } from '@/utils/errors';
import { P } from '@/utils/permissions';
import { toast } from '@/stores/toastStore';

function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" component="dt">
        {label}
      </Typography>
      <Typography component="dd" sx={{ m: 0, fontWeight: 500 }}>
        {value ?? '—'}
      </Typography>
    </Box>
  );
}

export default function EmployeeDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [terminationDate, setTerminationDate] = useState(toIsoDate(new Date()));
  const [reason, setReason] = useState('');
  const { data, loading, error, refetch } = useQuery(EmployeeQuery, { variables: { id } });
  const [deactivate, deactivateState] = useMutation(DeactivateEmployeeMutation);
  const [startOnboarding] = useMutation(StartOnboardingMutation);
  const employee = data?.employee;

  if (loading && !employee) return <CardSkeleton height={320} />;
  if (error && !employee) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!employee)
    return (
      <EmptyState
        title="Employee not found"
        text="The record does not exist or you do not have access to it."
      />
    );

  return (
    <>
      <PageHeader
        title={employee.fullName}
        breadcrumbs={[{ label: 'Employees', to: '/employees' }, { label: employee.fullName }]}
        actions={
          <>
            <Can permission={P.manageOnboarding}>
              <Button
                variant="outlined"
                startIcon={<UserPlus size={18} />}
                onClick={async () => {
                  try {
                    const result = await startOnboarding({ variables: { employeeId: employee.id } });
                    navigate(`/onboarding/${result.data?.startOnboarding.id}`);
                  } catch (e) {
                    toast.error(errorMessage(e));
                  }
                }}
              >
                Onboarding
              </Button>
            </Can>
            {employee.canEdit && (
              <>
                <Button
                  component={RouterLink}
                  to={`/employees/${employee.id}/edit`}
                  variant="contained"
                  startIcon={<Pencil size={18} />}
                >
                  Edit
                </Button>
                {employee.status !== 'INACTIVE' && (
                  <Button
                    color="error"
                    variant="outlined"
                    startIcon={<UserMinus size={18} />}
                    onClick={() => setDeactivateOpen(true)}
                  >
                    Deactivate
                  </Button>
                )}
              </>
            )}
          </>
        }
      />
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
            <PersonAvatar name={employee.fullName} size={64} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="h2" component="p">
                {employee.position?.title ?? 'No position'}
              </Typography>
              <Typography color="text.secondary">
                {employee.department?.name ?? 'No department'} · {employee.location?.name ?? 'No location'} ·{' '}
                {employee.employeeNumber}
              </Typography>
            </Box>
            <StatusChip status={employee.status} size="medium" />
          </Stack>
        </CardContent>
      </Card>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} aria-label="Employee sections" sx={{ mb: 2 }}>
        <Tab label="Overview" id="tab-0" aria-controls="panel-0" />
        <Tab label="Reporting line" id="tab-1" aria-controls="panel-1" />
        <Tab label={`Employment history (${employee.history.length})`} id="tab-2" aria-controls="panel-2" />
      </Tabs>
      <Box role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 0 && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Card>
                <CardContent>
                  <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
                    Employment
                  </Typography>
                  <Box
                    component="dl"
                    sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, m: 0 }}
                  >
                    <Field
                      label="Work email"
                      value={<Link href={`mailto:${employee.email}`}>{employee.email}</Link>}
                    />
                    <Field label="Employment type" value={humanize(employee.employmentType)} />
                    <Field label="Hire date" value={formatDate(employee.hireDate)} />
                    <Field label="Termination date" value={formatDate(employee.terminationDate)} />
                    <Field
                      label="Manager"
                      value={
                        employee.manager ? (
                          <Link component={RouterLink} to={`/employees/${employee.manager.id}`}>
                            {employee.manager.fullName}
                          </Link>
                        ) : (
                          '—'
                        )
                      }
                    />
                    <Field label="Login account" value={employee.hasAccount ? 'Yes' : 'No'} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Card>
                <CardContent>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
                    <Lock size={16} aria-hidden />
                    <Typography variant="h3" component="h2">
                      Personal &amp; compensation
                    </Typography>
                  </Stack>
                  {employee.canViewSensitive ? (
                    <Box
                      component="dl"
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                        gap: 2,
                        m: 0,
                      }}
                    >
                      <Field label="Phone" value={employee.phone} />
                      <Field label="Date of birth" value={formatDate(employee.dateOfBirth)} />
                      <Field label="Gender" value={employee.gender} />
                      <Field label="Annual salary" value={formatCurrency(employee.salary)} />
                    </Box>
                  ) : (
                    <Typography color="text.secondary">
                      Sensitive information is only visible to the employee and authorized HR staff.
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}
        {tab === 1 && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 5 }}>
              <Card>
                <CardContent>
                  <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
                    Reports to
                  </Typography>
                  {employee.manager ? (
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <PersonAvatar name={employee.manager.fullName} />
                      <Box>
                        <Link component={RouterLink} to={`/employees/${employee.manager.id}`}>
                          {employee.manager.fullName}
                        </Link>
                        <Typography variant="body2" color="text.secondary">
                          {employee.manager.position?.title}
                        </Typography>
                      </Box>
                    </Stack>
                  ) : (
                    <Typography color="text.secondary">No manager (top of the organization).</Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, md: 7 }}>
              <Card>
                <CardContent>
                  <Typography variant="h3" component="h2">
                    Direct reports ({employee.directReports.length})
                  </Typography>
                  <List dense>
                    {employee.directReports.map((r) => (
                      <ListItem key={r.id} disableGutters>
                        <ListItemAvatar>
                          <PersonAvatar name={r.fullName} size={32} />
                        </ListItemAvatar>
                        <ListItemText
                          primary={
                            <Link component={RouterLink} to={`/employees/${r.id}`}>
                              {r.fullName}
                            </Link>
                          }
                          secondary={r.position?.title}
                        />
                      </ListItem>
                    ))}
                  </List>
                  {employee.directReports.length === 0 && (
                    <Typography color="text.secondary">No direct reports.</Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}
        {tab === 2 && (
          <Card>
            <CardContent>
              {employee.history.length === 0 ? (
                <Typography color="text.secondary">No history visible to you.</Typography>
              ) : (
                <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                  {employee.history.map((h) => (
                    <Box
                      component="li"
                      key={h.id}
                      sx={{
                        display: 'flex',
                        gap: 2,
                        pb: 2,
                        borderLeft: 2,
                        borderColor: 'divider',
                        pl: 2,
                        ml: 1,
                        position: 'relative',
                      }}
                    >
                      <Box
                        sx={{
                          position: 'absolute',
                          left: -7,
                          top: 4,
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          bgcolor: 'primary.main',
                        }}
                        aria-hidden
                      />
                      <Box>
                        <Typography sx={{ fontWeight: 600 }}>{humanize(h.changeType)}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {formatDate(h.effectiveDate)} · {h.description}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        )}
      </Box>

      <Dialog
        open={deactivateOpen}
        onClose={() => setDeactivateOpen(false)}
        maxWidth="xs"
        fullWidth
        aria-labelledby="deactivate-title"
      >
        <DialogTitle id="deactivate-title">Deactivate {employee.fullName}?</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography color="text.secondary">
              The employee is marked inactive and their login is blocked. Direct reports must be reassigned
              first.
            </Typography>
            <TextField
              type="date"
              label="Termination date"
              value={terminationDate}
              onChange={(e) => setTerminationDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label="Reason (required)"
              multiline
              minRows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeactivateOpen(false)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            disabled={!reason.trim() || deactivateState.loading}
            onClick={async () => {
              try {
                await deactivate({ variables: { id: employee.id, terminationDate, reason } });
                toast.success(`${employee.fullName} was deactivated.`);
                setDeactivateOpen(false);
                refetch();
              } catch (e) {
                toast.error(errorMessage(e));
              }
            }}
          >
            Deactivate
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
