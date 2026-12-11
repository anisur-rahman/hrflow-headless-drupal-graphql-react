import { useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { useMutation, useQuery } from '@apollo/client';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Box,
  Button,
  Card,
  CardContent,
  LinearProgress,
  Link,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ArrowRight } from 'lucide-react';
import { OnboardingApplicationsQuery, OnboardingProgressQuery } from '@/graphql/queries/onboarding';
import { StartOnboardingMutation } from '@/graphql/mutations';
import type { OnboardingApplicationsQuery as Q, OnboardingStatus } from '@/graphql/generated/graphql';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusChip } from '@/components/common/StatusChip';
import { ErrorState } from '@/components/common/States';
import { useAuth } from '@/features/auth/useAuth';
import { formatDate } from '@/utils/format';
import { errorMessage } from '@/utils/errors';
import { P } from '@/utils/permissions';
import { toast } from '@/stores/toastStore';

type Row = Q['onboardingApplications']['items'][number];

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { can, viewer } = useAuth();
  const [status, setStatus] = useState<OnboardingStatus | ''>('');
  const [page, setPage] = useState(0);
  const mine = useQuery(OnboardingProgressQuery, { variables: {} });
  const list = useQuery(OnboardingApplicationsQuery, {
    variables: { status: status || undefined, offset: page * 25, limit: 25 },
  });
  const [start, startState] = useMutation(StartOnboardingMutation);
  const own = mine.data?.onboardingProgress;

  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        header: 'Tracking number',
        cell: ({ row }) => (
          <Link component={RouterLink} to={`/onboarding/${row.original.id}`} sx={{ fontWeight: 600 }}>
            {row.original.trackingNumber}
          </Link>
        ),
      },
      { header: 'Employee', cell: ({ row }) => row.original.employee.fullName },
      { header: 'Department', cell: ({ row }) => row.original.employee.department?.name ?? '—' },
      {
        header: 'Progress',
        cell: ({ row }) => (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 140 }}>
            <LinearProgress
              variant="determinate"
              value={row.original.progress}
              sx={{ flex: 1, height: 6, borderRadius: 3 }}
              aria-label={`${row.original.progress}% complete`}
            />
            <Typography variant="caption">{row.original.progress}%</Typography>
          </Stack>
        ),
      },
      {
        header: 'Approval',
        cell: ({ row }) =>
          row.original.approval
            ? `Level ${row.original.approval.currentLevel}/${row.original.approval.totalLevels}`
            : '—',
      },
      { header: 'Updated', cell: ({ row }) => formatDate(row.original.updatedAt) },
      { header: 'Status', cell: ({ row }) => <StatusChip status={row.original.status} /> },
    ],
    [],
  );

  return (
    <>
      <PageHeader
        title="Onboarding"
        subtitle="Ten-step new hire onboarding"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Onboarding' }]}
      />
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
            My onboarding
          </Typography>
          {own ? (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
              <Box sx={{ flex: 1 }}>
                <Typography>
                  {own.trackingNumber} · <StatusChip status={own.status} />
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={own.progress}
                  sx={{ mt: 1, height: 8, borderRadius: 4 }}
                  aria-label={`${own.progress}% complete`}
                />
              </Box>
              <Button
                variant="contained"
                endIcon={<ArrowRight size={18} />}
                onClick={() => navigate(`/onboarding/${own.id}`)}
              >
                {own.status === 'DRAFT' ? 'Resume' : 'View'}
              </Button>
            </Stack>
          ) : (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
              <Typography color="text.secondary" sx={{ flex: 1 }}>
                You have no onboarding in progress
                {viewer?.employee ? '' : ' (your account is not linked to an employee record)'}.
              </Typography>
              {viewer?.employee && (
                <Button
                  variant="outlined"
                  disabled={startState.loading}
                  onClick={async () => {
                    try {
                      const r = await start({ variables: {} });
                      navigate(`/onboarding/${r.data?.startOnboarding.id}`);
                    } catch (e) {
                      toast.error(errorMessage(e));
                    }
                  }}
                >
                  Start onboarding
                </Button>
              )}
            </Stack>
          )}
        </CardContent>
      </Card>

      <Card>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ p: 2, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
        >
          <Typography variant="h3" component="h2">
            {can(P.manageOnboarding) ? 'All onboarding applications' : 'My team’s onboarding'}
          </Typography>
          <TextField
            select
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as OnboardingStatus | '');
              setPage(0);
            }}
            sx={{ width: 200 }}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="DRAFT">Draft</MenuItem>
            <MenuItem value="SUBMITTED">Submitted</MenuItem>
            <MenuItem value="APPROVED">Approved</MenuItem>
            <MenuItem value="REJECTED">Rejected</MenuItem>
          </TextField>
        </Stack>
        {list.error && <ErrorState error={list.error} onRetry={() => list.refetch()} />}
        <DataTable
          caption="Onboarding applications"
          columns={columns}
          data={list.data?.onboardingApplications.items ?? []}
          loading={list.loading}
          total={list.data?.onboardingApplications.total ?? 0}
          page={page}
          pageSize={25}
          onPageChange={setPage}
        />
      </Card>
    </>
  );
}
