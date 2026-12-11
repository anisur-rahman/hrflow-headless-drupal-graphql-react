import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  FormGroup,
  Grid,
  IconButton,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { Plus, Shield, Trash2 } from 'lucide-react';
import { AuditLogsQuery, SystemSettingsQuery, SystemUsersQuery } from '@/graphql/queries/admin';
import { AssignRolesMutation, UpdateSystemSettingsMutation } from '@/graphql/mutations';
import type {
  AuditLogsQuery as AuditQ,
  SystemSettingsQuery as SettingsQ,
  SystemUsersQuery as UsersQ,
} from '@/graphql/generated/graphql';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { ErrorState } from '@/components/common/States';
import { useAuth } from '@/features/auth/useAuth';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDateTime, roleLabel } from '@/utils/format';
import { errorMessage, fieldErrors } from '@/utils/errors';
import { P } from '@/utils/permissions';
import { toast } from '@/stores/toastStore';

type User = UsersQ['systemUsers']['items'][number];
type Audit = AuditQ['auditLogs']['items'][number];
type Settings = SettingsQ['systemSettings'];

function UsersTab() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<User | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const term = useDebouncedValue(search);
  const { data, loading, error, refetch } = useQuery(SystemUsersQuery, {
    variables: { search: term || undefined, offset: page * 25, limit: 25 },
  });
  const [assign, { loading: saving }] = useMutation(AssignRolesMutation);
  const columns = useMemo<ColumnDef<User, unknown>[]>(
    () => [
      {
        header: 'User',
        cell: ({ row }) => (
          <Box>
            <strong>{row.original.name}</strong>
            <Box sx={{ fontSize: 12, color: 'text.secondary' }}>{row.original.email}</Box>
          </Box>
        ),
      },
      { header: 'Employee', cell: ({ row }) => row.original.employee?.fullName ?? '—' },
      {
        header: 'Roles',
        cell: ({ row }) => (
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5 }}>
            {row.original.roles.map((r) => (
              <Chip key={r} size="small" label={roleLabel(r)} />
            ))}
          </Stack>
        ),
      },
      { header: 'Status', cell: ({ row }) => (row.original.active ? 'Active' : 'Blocked') },
      { header: 'Last access', cell: ({ row }) => formatDateTime(row.original.lastAccess) },
      {
        id: 'a',
        header: 'Actions',
        cell: ({ row }) => (
          <Button
            size="small"
            startIcon={<Shield size={14} />}
            onClick={() => {
              setEditing(row.original);
              setRoles(row.original.roles);
            }}
            aria-label={`Edit roles of ${row.original.name}`}
          >
            Roles
          </Button>
        ),
      },
    ],
    [],
  );
  return (
    <Card>
      <Box sx={{ p: 2 }}>
        <TextField
          label="Search users"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          sx={{ maxWidth: 360 }}
        />
      </Box>
      {error && <ErrorState error={error} onRetry={() => refetch()} />}
      <DataTable
        caption="User accounts"
        columns={columns}
        data={data?.systemUsers.items ?? []}
        loading={loading}
        total={data?.systemUsers.total ?? 0}
        page={page}
        pageSize={25}
        onPageChange={setPage}
      />
      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        maxWidth="xs"
        fullWidth
        aria-labelledby="roles-title"
      >
        <DialogTitle id="roles-title">Roles for {editing?.name}</DialogTitle>
        <DialogContent>
          <FormGroup>
            {(data?.roles ?? []).map((role) => (
              <FormControlLabel
                key={role.id}
                control={
                  <Checkbox
                    checked={roles.includes(role.id)}
                    onChange={(e) =>
                      setRoles(e.target.checked ? [...roles, role.id] : roles.filter((r) => r !== role.id))
                    }
                  />
                }
                label={role.label}
              />
            ))}
          </FormGroup>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={saving}
            onClick={async () => {
              try {
                await assign({ variables: { userId: editing!.id, roles } });
                toast.success('Roles updated.');
                setEditing(null);
              } catch (e) {
                toast.error(errorMessage(e));
              }
            }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}

function AuditTab() {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(0);
  const term = useDebouncedValue(action);
  const { data, loading, error, refetch } = useQuery(AuditLogsQuery, {
    variables: { action: term || undefined, offset: page * 50, limit: 50 },
  });
  const columns = useMemo<ColumnDef<Audit, unknown>[]>(
    () => [
      { header: 'When', cell: ({ row }) => formatDateTime(row.original.createdAt) },
      { header: 'Actor', cell: ({ row }) => row.original.actor ?? 'System' },
      { header: 'Action', cell: ({ row }) => <code>{row.original.action}</code> },
      { header: 'Details', cell: ({ row }) => row.original.message },
      {
        header: 'Target',
        cell: ({ row }) =>
          row.original.targetType ? `${row.original.targetType} #${row.original.targetId}` : '—',
      },
      { header: 'IP', cell: ({ row }) => row.original.ip ?? '—' },
    ],
    [],
  );
  return (
    <Card>
      <Box sx={{ p: 2 }}>
        <TextField
          label="Filter by action prefix"
          placeholder="e.g. leave. or employee."
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(0);
          }}
          sx={{ maxWidth: 360 }}
        />
      </Box>
      {error && <ErrorState error={error} onRetry={() => refetch()} />}
      <DataTable
        caption="Audit log"
        columns={columns}
        data={data?.auditLogs.items ?? []}
        loading={loading}
        total={data?.auditLogs.total ?? 0}
        page={page}
        pageSize={50}
        onPageChange={setPage}
      />
    </Card>
  );
}

function SettingsTab() {
  const { data, loading, error, refetch } = useQuery(SystemSettingsQuery);
  const [save, { loading: saving }] = useMutation(UpdateSystemSettingsMutation, {
    refetchQueries: ['SystemSettings'],
  });
  const [form, setForm] = useState<Settings | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    if (data?.systemSettings) setForm(data.systemSettings);
  }, [data]);
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (loading || !form) return null;
  const num = (key: keyof Settings, label: string) => (
    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
      <TextField
        type="number"
        label={label}
        value={form[key] as number}
        error={!!errors[key]}
        helperText={errors[key]}
        onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })}
      />
    </Grid>
  );
  return (
    <Card>
      <CardContent>
        <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
          Leave & approval rules
        </Typography>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {num('annualLeaveDays', 'Annual leave days per year')}
          {num('sickLeaveDays', 'Sick leave days per year')}
          {num('personalLeaveDays', 'Personal leave days per year')}
          {num('carryOverMaxDays', 'Max annual days carried over')}
          {num('escalationDays', 'Escalate pending approvals after (days)')}
          {num('newHireEnrollmentDays', 'New hire benefits window (days)')}
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <TextField
              type="date"
              label="Open enrollment start"
              value={form.openEnrollmentStart ?? ''}
              onChange={(e) => setForm({ ...form, openEnrollmentStart: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <TextField
              type="date"
              label="Open enrollment end"
              value={form.openEnrollmentEnd ?? ''}
              onChange={(e) => setForm({ ...form, openEnrollmentEnd: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
        </Grid>
        <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
          Company holidays
        </Typography>
        {form.holidays.map((h, i) => (
          <Stack key={i} direction="row" spacing={1} sx={{ mb: 1, alignItems: 'center' }}>
            <TextField
              type="date"
              label="Date"
              value={h.date}
              onChange={(e) =>
                setForm({
                  ...form,
                  holidays: form.holidays.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)),
                })
              }
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ maxWidth: 180 }}
            />
            <TextField
              label="Name"
              value={h.name}
              onChange={(e) =>
                setForm({
                  ...form,
                  holidays: form.holidays.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)),
                })
              }
            />
            <IconButton
              onClick={() => setForm({ ...form, holidays: form.holidays.filter((_, j) => j !== i) })}
              aria-label={`Remove ${h.name}`}
            >
              <Trash2 size={18} />
            </IconButton>
          </Stack>
        ))}
        <Button
          startIcon={<Plus size={16} />}
          onClick={() => setForm({ ...form, holidays: [...form.holidays, { date: '', name: '' }] })}
        >
          Add holiday
        </Button>
        <Box sx={{ mt: 3, textAlign: 'right' }}>
          <Button
            variant="contained"
            disabled={saving}
            onClick={async () => {
              setErrors({});
              try {
                const {
                  annualLeaveDays,
                  sickLeaveDays,
                  personalLeaveDays,
                  carryOverMaxDays,
                  escalationDays,
                  openEnrollmentStart,
                  openEnrollmentEnd,
                  newHireEnrollmentDays,
                  holidays,
                } = form;
                await save({
                  variables: {
                    input: {
                      annualLeaveDays,
                      sickLeaveDays,
                      personalLeaveDays,
                      carryOverMaxDays,
                      escalationDays,
                      openEnrollmentStart,
                      openEnrollmentEnd,
                      newHireEnrollmentDays,
                      holidays: holidays.map(({ date, name }) => ({ date, name })),
                    },
                  },
                });
                toast.success('Settings saved.');
              } catch (e) {
                setErrors(fieldErrors(e));
                toast.error(errorMessage(e));
              }
            }}
          >
            Save settings
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function AdminPage() {
  const { can } = useAuth();
  const admin = can(P.administer);
  const [tab, setTab] = useState(admin ? 'users' : 'audit');
  return (
    <>
      <PageHeader
        title="Administration"
        subtitle="Users, roles, system settings and audit trail"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Administration' }]}
      />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }} aria-label="Administration sections">
        {admin && <Tab value="users" label="Users & roles" />}
        {admin && <Tab value="settings" label="System settings" />}
        {can(P.viewAuditLog) && <Tab value="audit" label="Audit log" />}
      </Tabs>
      {tab === 'users' && admin && <UsersTab />}
      {tab === 'settings' && admin && <SettingsTab />}
      {tab === 'audit' && <AuditTab />}
    </>
  );
}
