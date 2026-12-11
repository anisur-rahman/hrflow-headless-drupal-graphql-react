import { useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { useMutation, useQuery } from '@apollo/client';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Box,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
  Stack,
  Tab,
  Tabs,
  TextField,
} from '@mui/material';
import { Pencil, Plus } from 'lucide-react';
import { visuallyHidden } from '@mui/utils';
import { DepartmentsQuery, LocationsQuery, PositionsQuery } from '@/graphql/queries/employees';
import { SaveDepartmentMutation } from '@/graphql/mutations';
import type {
  DepartmentsQuery as DepartmentsQueryType,
  LocationsQuery as LocationsQueryType,
  PositionsQuery as PositionsQueryType,
} from '@/graphql/generated/graphql';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { ErrorState } from '@/components/common/States';
import { useAuth } from '@/features/auth/useAuth';
import { formatCurrency } from '@/utils/format';
import { errorMessage, fieldErrors } from '@/utils/errors';
import { P } from '@/utils/permissions';
import { toast } from '@/stores/toastStore';

type Department = DepartmentsQueryType['departments'][number];
type Position = PositionsQueryType['positions'][number];
type Location = LocationsQueryType['locations'][number];
type TabKey = 'departments' | 'positions' | 'locations';

function DepartmentDialog({
  department,
  onClose,
}: {
  department: Department | 'new' | null;
  onClose: () => void;
}) {
  const editing = department && department !== 'new' ? department : null;
  const [name, setName] = useState(editing?.name ?? '');
  const [code, setCode] = useState(editing?.code ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [save, { loading }] = useMutation(SaveDepartmentMutation, { refetchQueries: ['Departments'] });

  return (
    <Dialog open={!!department} onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="dept-title">
      <DialogTitle id="dept-title">{editing ? `Edit ${editing.name}` : 'New department'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            label="Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={!!errors.name}
            helperText={errors.name}
          />
          <TextField
            label="Code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            error={!!errors.code}
            helperText={errors.code ?? 'Short unique code, e.g. ENG'}
            slotProps={{ htmlInput: { maxLength: 16 } }}
          />
          <TextField
            label="Description"
            multiline
            minRows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={loading || !name.trim() || !code.trim()}
          onClick={async () => {
            try {
              await save({ variables: { id: editing?.id, input: { name, code, description } } });
              toast.success('Department saved.');
              onClose();
            } catch (e) {
              setErrors(fieldErrors(e));
              toast.error(errorMessage(e));
            }
          }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function OrganizationPage({ tab }: { tab: TabKey }) {
  const navigate = useNavigate();
  const { can } = useAuth();
  const [editing, setEditing] = useState<Department | 'new' | null>(null);
  const departments = useQuery(DepartmentsQuery, { skip: tab !== 'departments' });
  const positions = useQuery(PositionsQuery, { skip: tab !== 'positions' });
  const locations = useQuery(LocationsQuery, { skip: tab !== 'locations' });
  const manage = can(P.manageOrganization);
  const sensitive = can(P.viewSensitive);

  const departmentColumns = useMemo<ColumnDef<Department, unknown>[]>(
    () => [
      {
        header: 'Department',
        cell: ({ row }) => (
          <Link
            component={RouterLink}
            to={`/employees?department=${row.original.id}`}
            underline="hover"
            sx={{ fontWeight: 600 }}
          >
            {row.original.name}
          </Link>
        ),
      },
      { header: 'Code', cell: ({ row }) => row.original.code },
      { header: 'Head', cell: ({ row }) => row.original.head?.fullName ?? '—' },
      { header: 'Headcount', cell: ({ row }) => row.original.headcount },
      { header: 'Description', cell: ({ row }) => row.original.description ?? '—' },
      ...(manage
        ? [
            {
              id: 'actions',
              header: () => (
                <Box component="span" sx={visuallyHidden}>
                  Actions
                </Box>
              ),
              cell: ({ row }: { row: { original: Department } }) => (
                <Button
                  size="small"
                  startIcon={<Pencil size={14} />}
                  onClick={() => setEditing(row.original)}
                  aria-label={`Edit ${row.original.name}`}
                >
                  Edit
                </Button>
              ),
            } as ColumnDef<Department, unknown>,
          ]
        : []),
    ],
    [manage],
  );

  const positionColumns = useMemo<ColumnDef<Position, unknown>[]>(
    () => [
      { header: 'Position', cell: ({ row }) => <strong>{row.original.title}</strong> },
      { header: 'Code', cell: ({ row }) => row.original.code },
      { header: 'Grade', cell: ({ row }) => row.original.grade ?? '—' },
      { header: 'Department', cell: ({ row }) => row.original.department?.name ?? '—' },
      ...(sensitive
        ? [
            {
              header: 'Salary range',
              cell: ({ row }: { row: { original: Position } }) =>
                `${formatCurrency(row.original.salaryMin)} – ${formatCurrency(row.original.salaryMax)}`,
            } as ColumnDef<Position, unknown>,
          ]
        : []),
    ],
    [sensitive],
  );

  const locationColumns = useMemo<ColumnDef<Location, unknown>[]>(
    () => [
      { header: 'Location', cell: ({ row }) => <strong>{row.original.name}</strong> },
      {
        header: 'Address',
        cell: ({ row }) =>
          [row.original.address, row.original.city, row.original.state].filter(Boolean).join(', ') || '—',
      },
      { header: 'Country', cell: ({ row }) => row.original.country ?? '—' },
      { header: 'Time zone', cell: ({ row }) => row.original.timezone ?? '—' },
      { header: 'Headcount', cell: ({ row }) => row.original.headcount },
    ],
    [],
  );

  const active = tab === 'departments' ? departments : tab === 'positions' ? positions : locations;
  return (
    <>
      <PageHeader
        title="Organization"
        subtitle="Departments, positions and office locations"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Organization' }]}
        actions={
          manage && tab === 'departments' ? (
            <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setEditing('new')}>
              New department
            </Button>
          ) : undefined
        }
      />
      <Tabs
        value={tab}
        onChange={(_, value: TabKey) => navigate(`/${value}`)}
        sx={{ mb: 2 }}
        aria-label="Organization sections"
      >
        <Tab value="departments" label="Departments" />
        <Tab value="positions" label="Positions" />
        <Tab value="locations" label="Locations" />
      </Tabs>
      {active.error && <ErrorState error={active.error} onRetry={() => active.refetch()} />}
      <Card>
        {tab === 'departments' && (
          <DataTable
            caption="Departments"
            columns={departmentColumns}
            data={departments.data?.departments ?? []}
            loading={departments.loading}
          />
        )}
        {tab === 'positions' && (
          <DataTable
            caption="Positions"
            columns={positionColumns}
            data={positions.data?.positions ?? []}
            loading={positions.loading}
          />
        )}
        {tab === 'locations' && (
          <DataTable
            caption="Office locations"
            columns={locationColumns}
            data={locations.data?.locations ?? []}
            loading={locations.loading}
          />
        )}
      </Card>
      {editing && (
        <DepartmentDialog
          key={editing === 'new' ? 'new' : editing.id}
          department={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
