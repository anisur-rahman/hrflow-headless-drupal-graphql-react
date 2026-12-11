import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { useMutation, useQuery } from '@apollo/client';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  LinearProgress,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { CalendarDays, Plus } from 'lucide-react';
import { LeaveOverviewQuery } from '@/graphql/queries/leave';
import {
  ApproveLeaveRequestMutation,
  CancelLeaveRequestMutation,
  RejectLeaveRequestMutation,
} from '@/graphql/mutations';
import type { LeaveRequestFieldsFragment, LeaveScope, LeaveStatus } from '@/graphql/generated/graphql';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusChip } from '@/components/common/StatusChip';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ErrorState } from '@/components/common/States';
import { useAuth } from '@/features/auth/useAuth';
import { formatDate, humanize } from '@/utils/format';
import { errorMessage } from '@/utils/errors';
import { P } from '@/utils/permissions';
import { toast } from '@/stores/toastStore';
type Row = LeaveRequestFieldsFragment;
type Action = { kind: 'cancel' | 'approve' | 'reject'; row: Row } | null;

export default function LeavePage() {
  const { can, viewer } = useAuth();
  const isManager = (viewer?.roles ?? []).includes('manager') || can(P.manageLeave);
  const [scope, setScope] = useState<LeaveScope>('MINE');
  const [status, setStatus] = useState<LeaveStatus | ''>('');
  const [page, setPage] = useState(0);
  const [action, setAction] = useState<Action>(null);
  const year = new Date().getFullYear();
  const { data, loading, error, refetch } = useQuery(LeaveOverviewQuery, {
    variables: { filter: { scope, status: status || undefined }, offset: page * 25, limit: 25, year },
  });
  const refetchQueries = ['LeaveOverview', 'ApprovalInbox', 'Dashboard'];
  const [cancel, cancelState] = useMutation(CancelLeaveRequestMutation, { refetchQueries });
  const [approve, approveState] = useMutation(ApproveLeaveRequestMutation, { refetchQueries });
  const [reject, rejectState] = useMutation(RejectLeaveRequestMutation, { refetchQueries });

  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      ...(scope !== 'MINE'
        ? [
            {
              header: 'Employee',
              cell: ({ row }: { row: { original: Row } }) => row.original.employee.fullName,
            } as ColumnDef<Row, unknown>,
          ]
        : []),
      { header: 'Type', cell: ({ row }) => humanize(row.original.leaveType) },
      {
        header: 'Dates',
        cell: ({ row }) => `${formatDate(row.original.startDate)} – ${formatDate(row.original.endDate)}`,
      },
      { header: 'Days', cell: ({ row }) => row.original.days },
      { header: 'Reason', cell: ({ row }) => row.original.reason || '—' },
      { header: 'Status', cell: ({ row }) => <StatusChip status={row.original.status} /> },
      {
        header: 'Decision',
        cell: ({ row }) =>
          row.original.decidedBy
            ? `${row.original.decidedBy.fullName}${row.original.decisionComment ? `: ${row.original.decisionComment}` : ''}`
            : '—',
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <Stack direction="row" spacing={0.5}>
            {row.original.canDecide && (
              <>
                <Button size="small" onClick={() => setAction({ kind: 'approve', row: row.original })}>
                  Approve
                </Button>
                <Button
                  size="small"
                  color="error"
                  onClick={() => setAction({ kind: 'reject', row: row.original })}
                >
                  Reject
                </Button>
              </>
            )}
            {row.original.canCancel && (
              <Button
                size="small"
                color="error"
                onClick={() => setAction({ kind: 'cancel', row: row.original })}
              >
                Cancel
              </Button>
            )}
          </Stack>
        ),
      },
    ],
    [scope],
  );

  const run = async (comment: string) => {
    if (!action) return;
    try {
      if (action.kind === 'cancel') {
        await cancel({ variables: { id: action.row.id } });
        toast.success('Leave request cancelled and balance restored.');
      } else {
        if (action.kind === 'approve') await approve({ variables: { id: action.row.id, comment } });
        else await reject({ variables: { id: action.row.id, comment } });
        toast.success(action.kind === 'approve' ? 'Leave approved.' : 'Leave rejected.');
      }
      setAction(null);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Leave"
        subtitle="Balances, requests and approvals"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Leave' }]}
        actions={
          <>
            <Button
              component={RouterLink}
              to="/leave/calendar"
              variant="outlined"
              startIcon={<CalendarDays size={18} />}
            >
              Team calendar
            </Button>
            <Button component={RouterLink} to="/leave/new" variant="contained" startIcon={<Plus size={18} />}>
              Request leave
            </Button>
          </>
        }
      />
      <Grid container spacing={2} sx={{ mb: 2 }}>
        {(data?.leaveBalance ?? []).map((b) => (
          <Grid key={b.id} size={{ xs: 12, sm: 4 }}>
            <Card>
              <CardContent>
                <Typography variant="body2" color="text.secondary">
                  {humanize(b.leaveType)} leave {b.year}
                </Typography>
                <Typography sx={{ fontSize: 28, fontWeight: 700 }}>
                  {b.available}{' '}
                  <Typography component="span" color="text.secondary">
                    days available
                  </Typography>
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={b.entitled ? ((b.used + b.pending) / b.entitled) * 100 : 0}
                  sx={{ my: 1, height: 8, borderRadius: 4 }}
                  aria-label={`${humanize(b.leaveType)} leave used`}
                />
                <Typography variant="caption" color="text.secondary">
                  Entitled {b.entitled} · Used {b.used} · Pending {b.pending}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      <Card>
        <Box
          sx={{
            px: 2,
            pt: 1,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 2,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Tabs
            value={scope}
            onChange={(_, v) => {
              setScope(v);
              setPage(0);
            }}
            aria-label="Leave request scope"
          >
            <Tab value="MINE" label="My requests" />
            {isManager && <Tab value="TEAM" label="My team" />}
            {can(P.manageLeave) && <Tab value="ALL" label="All employees" />}
          </Tabs>
          <TextField
            select
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as LeaveStatus | '');
              setPage(0);
            }}
            sx={{ width: 180 }}
          >
            <MenuItem value="">All</MenuItem>
            {['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].map((s) => (
              <MenuItem key={s} value={s}>
                {humanize(s)}
              </MenuItem>
            ))}
          </TextField>
        </Box>
        {error && <ErrorState error={error} onRetry={() => refetch()} />}
        <DataTable
          caption="Leave requests"
          columns={columns}
          data={data?.leaveRequests.items ?? []}
          loading={loading}
          total={data?.leaveRequests.total ?? 0}
          page={page}
          pageSize={25}
          onPageChange={setPage}
          emptyTitle="No leave requests"
        />
      </Card>
      <ConfirmDialog
        open={!!action}
        title={
          action?.kind === 'cancel'
            ? 'Cancel leave request?'
            : action?.kind === 'approve'
              ? 'Approve leave?'
              : 'Reject leave?'
        }
        description={
          action
            ? `${humanize(action.row.leaveType)} leave for ${action.row.employee.fullName}, ${formatDate(action.row.startDate)} – ${formatDate(action.row.endDate)} (${action.row.days} days).`
            : undefined
        }
        comment={action?.kind === 'reject' ? 'required' : action?.kind === 'approve' ? 'optional' : undefined}
        destructive={action?.kind !== 'approve'}
        confirmLabel={
          action?.kind === 'cancel' ? 'Cancel request' : action?.kind === 'approve' ? 'Approve' : 'Reject'
        }
        busy={cancelState.loading || approveState.loading || rejectState.loading}
        onConfirm={run}
        onClose={() => setAction(null)}
      />
    </>
  );
}
