import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import {
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Pagination,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { Check, Forward, X } from 'lucide-react';
import { ApprovalInboxQuery } from '@/graphql/queries/approvals';
import { EmployeesQuery } from '@/graphql/queries/employees';
import { ApproveRequestMutation, DelegateApprovalMutation, RejectRequestMutation } from '@/graphql/mutations';
import type { ApprovalBox, ApprovalFieldsFragment } from '@/graphql/generated/graphql';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusChip } from '@/components/common/StatusChip';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/common/States';
import { useAuth } from '@/features/auth/useAuth';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDateTime, humanize } from '@/utils/format';
import { errorMessage } from '@/utils/errors';
import { P } from '@/utils/permissions';
import { toast } from '@/stores/toastStore';

const PAGE = 10;

function DelegateDialog({ approval, onClose }: { approval: ApprovalFieldsFragment; onClose: () => void }) {
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search);
  const [choice, setChoice] = useState<{ id: string; fullName: string } | null>(null);
  const people = useQuery(EmployeesQuery, {
    variables: { filter: { search: term || undefined, status: 'ACTIVE' }, limit: 15 },
  });
  const [delegate, { loading }] = useMutation(DelegateApprovalMutation, {
    refetchQueries: ['ApprovalInbox'],
  });
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="delegate-title">
      <DialogTitle id="delegate-title">Delegate approval</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          {approval.title}
        </Typography>
        <Autocomplete
          options={people.data?.employees.items ?? []}
          getOptionLabel={(o) => o.fullName}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          value={choice}
          onChange={(_, v) => setChoice(v)}
          onInputChange={(_, v) => setSearch(v)}
          renderInput={(params) => <TextField {...params} label="Delegate to" />}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!choice || loading}
          onClick={async () => {
            try {
              await delegate({ variables: { id: approval.id, employeeId: choice!.id } });
              toast.success(`Delegated to ${choice!.fullName}.`);
              onClose();
            } catch (e) {
              toast.error(errorMessage(e));
            }
          }}
        >
          Delegate
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function ApprovalCard({
  approval,
  onDecide,
  onDelegate,
}: {
  approval: ApprovalFieldsFragment;
  onDecide: (kind: 'approve' | 'reject') => void;
  onDelegate: () => void;
}) {
  return (
    <Card>
      <CardContent>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ justifyContent: 'space-between' }}>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ mb: 0.5, flexWrap: 'wrap', gap: 1 }}>
              <Chip size="small" label={humanize(approval.type)} />
              <StatusChip status={approval.status} />
              <Chip
                size="small"
                variant="outlined"
                label={`Level ${approval.currentLevel} of ${approval.totalLevels}: ${humanize(approval.levels[approval.currentLevel - 1] ?? approval.approverRole ?? '')}`}
              />
            </Stack>
            <Typography variant="h3" component="h2">
              {approval.title}
            </Typography>
            {approval.summary && <Typography color="text.secondary">{approval.summary}</Typography>}
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Requested by {approval.requester?.fullName ?? 'HR'} · {formatDateTime(approval.createdAt)}
              {approval.approver
                ? ` · Assigned to ${approval.approver.fullName}`
                : approval.status === 'PENDING'
                  ? ' · HR queue'
                  : ''}
            </Typography>
          </Box>
          {approval.canDecide && (
            <Stack direction={{ xs: 'row', md: 'column' }} spacing={1} sx={{ flexShrink: 0 }}>
              <Button
                variant="contained"
                color="success"
                startIcon={<Check size={16} />}
                onClick={() => onDecide('approve')}
              >
                Approve
              </Button>
              <Button
                variant="outlined"
                color="error"
                startIcon={<X size={16} />}
                onClick={() => onDecide('reject')}
              >
                Reject
              </Button>
              <Button size="small" startIcon={<Forward size={16} />} onClick={onDelegate}>
                Delegate
              </Button>
            </Stack>
          )}
        </Stack>
        {approval.history.length > 0 && (
          <Box
            component="ol"
            sx={{ mt: 2, mb: 0, pl: 2, color: 'text.secondary' }}
            aria-label="Approval history"
          >
            {approval.history.map((h, i) => (
              <li key={i}>
                <Typography variant="body2">
                  {formatDateTime(h.at)} · {h.action} by {h.actor} (level {h.level})
                  {h.comment ? ` – “${h.comment}”` : ''}
                </Typography>
              </li>
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

export default function ApprovalsPage() {
  const { can } = useAuth();
  const [box, setBox] = useState<ApprovalBox>('INBOX');
  const [page, setPage] = useState(1);
  const [decision, setDecision] = useState<{
    kind: 'approve' | 'reject';
    approval: ApprovalFieldsFragment;
  } | null>(null);
  const [delegating, setDelegating] = useState<ApprovalFieldsFragment | null>(null);
  const { data, loading, error, refetch } = useQuery(ApprovalInboxQuery, {
    variables: { box, offset: (page - 1) * PAGE, limit: PAGE },
  });
  const refetchQueries = ['ApprovalInbox', 'Dashboard', 'LeaveOverview'];
  const [approve, approveState] = useMutation(ApproveRequestMutation, { refetchQueries });
  const [reject, rejectState] = useMutation(RejectRequestMutation, { refetchQueries });
  const items = data?.approvalInbox.items ?? [];
  const total = data?.approvalInbox.total ?? 0;

  return (
    <>
      <PageHeader
        title="Approvals"
        subtitle="Leave, onboarding and hiring decisions"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Approvals' }]}
      />
      <Tabs
        value={box}
        onChange={(_, v) => {
          setBox(v);
          setPage(1);
        }}
        sx={{ mb: 2 }}
        aria-label="Approval views"
      >
        <Tab value="INBOX" label={`Waiting for me${box === 'INBOX' && data ? ` (${total})` : ''}`} />
        <Tab value="MY_REQUESTS" label="My requests" />
        {can(P.viewAllApprovals, P.administer) && <Tab value="ALL" label="All approvals" />}
      </Tabs>
      {error && <ErrorState error={error} onRetry={() => refetch()} />}
      {loading && !data ? (
        <TableSkeleton />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            title={box === 'INBOX' ? 'Nothing waiting for you' : 'No requests'}
            text={box === 'INBOX' ? 'New requests assigned to you will appear here.' : undefined}
          />
        </Card>
      ) : (
        <Grid container spacing={2}>
          {items.map((a) => (
            <Grid key={a.id} size={12}>
              <ApprovalCard
                approval={a}
                onDecide={(kind) => setDecision({ kind, approval: a })}
                onDelegate={() => setDelegating(a)}
              />
            </Grid>
          ))}
        </Grid>
      )}
      {total > PAGE && (
        <Pagination
          sx={{ mt: 2 }}
          count={Math.ceil(total / PAGE)}
          page={page}
          onChange={(_, p) => setPage(p)}
        />
      )}
      <ConfirmDialog
        open={!!decision}
        title={decision?.kind === 'approve' ? 'Approve request' : 'Reject request'}
        description={decision?.approval.title}
        comment={decision?.kind === 'reject' ? 'required' : 'optional'}
        destructive={decision?.kind === 'reject'}
        confirmLabel={decision?.kind === 'approve' ? 'Approve' : 'Reject'}
        busy={approveState.loading || rejectState.loading}
        onClose={() => setDecision(null)}
        onConfirm={async (comment) => {
          if (!decision) return;
          try {
            if (decision.kind === 'approve')
              await approve({ variables: { id: decision.approval.id, comment } });
            else await reject({ variables: { id: decision.approval.id, comment } });
            toast.success(decision.kind === 'approve' ? 'Approved.' : 'Rejected.');
            setDecision(null);
          } catch (e) {
            toast.error(errorMessage(e));
          }
        }}
      />
      {delegating && <DelegateDialog approval={delegating} onClose={() => setDelegating(null)} />}
    </>
  );
}
