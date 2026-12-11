import { Link as RouterLink } from 'react-router';
import { useQuery } from '@apollo/client';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import {
  Briefcase,
  CalendarCheck,
  CalendarDays,
  CheckSquare,
  UserCheck,
  UserPlus,
  Users,
  UsersRound,
} from 'lucide-react';
import { DashboardQuery } from '@/graphql/queries/reports';
import { LeaveOverviewQuery } from '@/graphql/queries/leave';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ErrorState } from '@/components/common/States';
import { ChartCard } from '@/components/charts/ChartCard';
import { HorizontalBarChart, TrendChart } from '@/components/charts/Charts';
import { useAuth } from '@/features/auth/useAuth';
import { formatDateTime, humanize } from '@/utils/format';
import { P } from '@/utils/permissions';

const SCOPE_LABEL: Record<string, string> = {
  ORGANIZATION: 'Organization-wide',
  TEAM: 'Your reporting line',
  SELF: 'Your own records',
};

export default function DashboardPage() {
  const { viewer, can } = useAuth();
  const { data, loading, error, refetch } = useQuery(DashboardQuery);
  const leave = useQuery(LeaveOverviewQuery, { variables: { limit: 1 } });
  const stats = data?.dashboardStatistics;
  const firstName = viewer?.employee?.firstName ?? viewer?.name;
  const selfOnly = stats?.scope === 'SELF';
  const annual = leave.data?.leaveBalance.find((b) => b.leaveType === 'ANNUAL');

  // Role-specific cards: individual contributors see their own numbers,
  // managers their team, HR the whole organization.
  const cards = selfOnly
    ? [
        {
          label: 'Annual leave available',
          value: annual?.available,
          icon: <CalendarDays size={20} />,
          hint: 'Days this year',
        },
        {
          label: 'Pending approvals',
          value: stats?.pendingApprovals,
          icon: <CheckSquare size={20} />,
          hint: 'Waiting for you',
        },
        { label: 'Open internal jobs', value: stats?.openJobs, icon: <Briefcase size={20} /> },
        {
          label: 'My onboarding',
          value: stats?.onboardingInProgress ? 'In progress' : 'None open',
          icon: <UserPlus size={20} />,
        },
      ]
    : [
        { label: 'Total employees', value: stats?.totalEmployees, icon: <Users size={20} /> },
        { label: 'Active employees', value: stats?.activeEmployees, icon: <UserCheck size={20} /> },
        { label: 'New hires', value: stats?.newHires, icon: <UserPlus size={20} />, hint: 'Last 30 days' },
        { label: 'On leave today', value: stats?.onLeaveToday, icon: <CalendarCheck size={20} /> },
        {
          label: 'Pending approvals',
          value: stats?.pendingApprovals,
          icon: <CheckSquare size={20} />,
          hint: 'Waiting for you',
        },
        { label: 'Open jobs', value: stats?.openJobs, icon: <Briefcase size={20} /> },
        ...(can(P.manageRecruitment)
          ? [{ label: 'Active candidates', value: stats?.activeCandidates, icon: <UsersRound size={20} /> }]
          : []),
        { label: 'Onboarding in progress', value: stats?.onboardingInProgress, icon: <UserPlus size={20} /> },
      ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={
          <>
            Welcome back, {firstName}.{' '}
            {stats && <Chip size="small" label={SCOPE_LABEL[stats.scope] ?? stats.scope} sx={{ ml: 1 }} />}
          </>
        }
        actions={
          <>
            <Button
              component={RouterLink}
              to="/leave/new"
              variant="contained"
              startIcon={<CalendarDays size={18} />}
            >
              Request leave
            </Button>
            <Button
              component={RouterLink}
              to="/approvals"
              variant="outlined"
              startIcon={<CheckSquare size={18} />}
            >
              Approvals
            </Button>
          </>
        }
      />
      {error && <ErrorState error={error} onRetry={() => refetch()} />}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        {cards.map((card) => (
          <Grid key={card.label} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...card} loading={loading && !stats} />
          </Grid>
        ))}
      </Grid>
      <Grid container spacing={2}>
        {!selfOnly && (
          <>
            <Grid size={{ xs: 12, lg: 7 }}>
              <ChartCard
                title="Headcount by department"
                subtitle="Active employees, top departments"
                data={stats?.departmentHeadcount ?? []}
                valueLabel="Employees"
              >
                <HorizontalBarChart data={stats?.departmentHeadcount ?? []} valueLabel="Employees" />
              </ChartCard>
            </Grid>
            <Grid size={{ xs: 12, lg: 5 }}>
              <ChartCard
                title="Hires per month"
                subtitle="Last 12 months"
                data={stats?.hiresByMonth ?? []}
                valueLabel="Hires"
              >
                <TrendChart
                  data={(stats?.hiresByMonth ?? []).map((d) => ({ ...d, label: d.label.slice(5) }))}
                  valueLabel="Hires"
                />
              </ChartCard>
            </Grid>
          </>
        )}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h3" component="h2">
                  My leave balance
                </Typography>
                <Button component={RouterLink} to="/leave" size="small">
                  View leave
                </Button>
              </Stack>
              {(leave.data?.leaveBalance ?? []).map((b) => (
                <Box key={b.id} sx={{ mb: 2 }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {humanize(b.leaveType)} leave
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {b.available} of {b.entitled} days available
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={b.entitled ? Math.min(100, ((b.used + b.pending) / b.entitled) * 100) : 0}
                    sx={{ mt: 0.75, height: 8, borderRadius: 4 }}
                    aria-label={`${humanize(b.leaveType)} leave used`}
                  />
                </Box>
              ))}
              {!leave.loading && leave.data?.leaveBalance.length === 0 && (
                <Typography color="text.secondary">No leave balances.</Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
                Recent activity
              </Typography>
              {stats?.recentActivity.length ? (
                <List dense disablePadding>
                  {stats.recentActivity.map((a) => (
                    <ListItem key={a.id} disableGutters divider>
                      <ListItemText
                        primary={a.message}
                        secondary={`${a.actor} · ${formatDateTime(a.createdAt)}`}
                      />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Stack spacing={1}>
                  <Typography color="text.secondary">Quick links</Typography>
                  <Button component={RouterLink} to="/benefits" variant="outlined">
                    Review my benefits
                  </Button>
                  <Button component={RouterLink} to="/documents" variant="outlined">
                    Company policies and documents
                  </Button>
                  <Button component={RouterLink} to="/onboarding" variant="outlined">
                    Onboarding
                  </Button>
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
}
