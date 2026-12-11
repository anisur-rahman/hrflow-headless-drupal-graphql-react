import { useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import { useApolloClient, useQuery } from '@apollo/client';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { Box, Button, Card, Grid, Link, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { Download, Plus } from 'lucide-react';
import { EmployeesQuery, OrganizationOptionsQuery } from '@/graphql/queries/employees';
import type {
  EmployeeSortField,
  EmployeeStatus,
  EmploymentType,
  EmployeesQuery as EmployeesQueryType,
} from '@/graphql/generated/graphql';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusChip } from '@/components/common/StatusChip';
import { PersonAvatar } from '@/components/common/PersonAvatar';
import { ErrorState } from '@/components/common/States';
import { Can } from '@/features/auth/Can';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { downloadCsv } from '@/utils/csv';
import { formatDate, humanize } from '@/utils/format';
import { P } from '@/utils/permissions';
import { toast } from '@/stores/toastStore';
import { EMPLOYEE_STATUSES, EMPLOYMENT_TYPES } from './labels';

type Row = EmployeesQueryType['employees']['items'][number];

const SORT_FIELDS: Record<string, EmployeeSortField> = {
  name: 'NAME',
  employeeNumber: 'EMPLOYEE_NUMBER',
  hireDate: 'HIRE_DATE',
  department: 'DEPARTMENT',
};

export default function EmployeesPage() {
  const navigate = useNavigate();
  const client = useApolloClient();
  const [search, setSearch] = useState('');
  const [params] = useSearchParams();
  const [departmentId, setDepartmentId] = useState(params.get('department') ?? '');
  const [status, setStatus] = useState<EmployeeStatus | ''>('ACTIVE');
  const [employmentType, setEmploymentType] = useState<EmploymentType | ''>('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [sorting, setSorting] = useState<SortingState>([{ id: 'name', desc: false }]);
  const debouncedSearch = useDebouncedValue(search);
  const options = useQuery(OrganizationOptionsQuery);

  const filter = {
    search: debouncedSearch || undefined,
    departmentId: departmentId || undefined,
    status: status || undefined,
    employmentType: employmentType || undefined,
  };
  const sort = sorting[0];
  const { data, loading, error, refetch } = useQuery(EmployeesQuery, {
    variables: {
      filter,
      sort: SORT_FIELDS[sort?.id ?? 'name'],
      direction: sort?.desc ? 'DESC' : 'ASC',
      offset: page * pageSize,
      limit: pageSize,
    },
  });

  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        id: 'name',
        header: 'Employee',
        cell: ({ row }) => (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <PersonAvatar name={row.original.fullName} size={32} />
            <Box sx={{ minWidth: 0 }}>
              <Link
                component={RouterLink}
                to={`/employees/${row.original.id}`}
                sx={{ fontWeight: 600 }}
                underline="hover"
              >
                {row.original.fullName}
              </Link>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {row.original.position?.title ?? '—'}
              </Typography>
            </Box>
          </Stack>
        ),
      },
      { id: 'employeeNumber', header: 'Number', cell: ({ row }) => row.original.employeeNumber },
      { id: 'department', header: 'Department', cell: ({ row }) => row.original.department?.name ?? '—' },
      {
        id: 'manager',
        header: 'Manager',
        enableSorting: false,
        cell: ({ row }) => row.original.manager?.fullName ?? '—',
      },
      {
        id: 'type',
        header: 'Type',
        enableSorting: false,
        cell: ({ row }) => humanize(row.original.employmentType),
      },
      { id: 'hireDate', header: 'Hire date', cell: ({ row }) => formatDate(row.original.hireDate) },
      {
        id: 'status',
        header: 'Status',
        enableSorting: false,
        cell: ({ row }) => <StatusChip status={row.original.status} />,
      },
    ],
    [],
  );

  const exportCsv = async () => {
    // Export the current filter (up to 500 rows) without changing the view.
    const result = await client.query({
      query: EmployeesQuery,
      variables: { filter, sort: 'NAME', direction: 'ASC', offset: 0, limit: 100 },
      fetchPolicy: 'network-only',
    });
    const rows = [...result.data.employees.items];
    for (let offset = 100; offset < Math.min(result.data.employees.total, 500); offset += 100) {
      const next = await client.query({
        query: EmployeesQuery,
        variables: { filter, sort: 'NAME', direction: 'ASC', offset, limit: 100 },
        fetchPolicy: 'network-only',
      });
      rows.push(...next.data.employees.items);
    }
    downloadCsv('employees.csv', rows, [
      { header: 'Employee number', value: (r) => r.employeeNumber },
      { header: 'First name', value: (r) => r.firstName },
      { header: 'Last name', value: (r) => r.lastName },
      { header: 'Email', value: (r) => r.email },
      { header: 'Department', value: (r) => r.department?.name },
      { header: 'Position', value: (r) => r.position?.title },
      { header: 'Location', value: (r) => r.location?.name },
      { header: 'Manager', value: (r) => r.manager?.fullName },
      { header: 'Employment type', value: (r) => humanize(r.employmentType) },
      { header: 'Hire date', value: (r) => r.hireDate },
      { header: 'Status', value: (r) => humanize(r.status) },
    ]);
    toast.success(`Exported ${rows.length} employees.`);
  };

  const resetPage =
    <T,>(setter: (v: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(0);
    };

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle={data ? `${data.employees.total} employees match your filters` : 'Employee directory'}
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Employees' }]}
        actions={
          <>
            <Button
              variant="outlined"
              startIcon={<Download size={18} />}
              onClick={exportCsv}
              disabled={!data?.employees.total}
            >
              Export CSV
            </Button>
            <Can permission={P.manageEmployees}>
              <Button
                variant="contained"
                startIcon={<Plus size={18} />}
                onClick={() => navigate('/employees/new')}
              >
                Add employee
              </Button>
            </Can>
          </>
        }
      />
      <Card>
        <Grid container spacing={2} sx={{ p: 2 }} role="search" aria-label="Filter employees">
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              label="Search"
              placeholder="Name, email or employee number"
              value={search}
              onChange={(e) => resetPage(setSearch)(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4, md: 3 }}>
            <TextField
              select
              label="Department"
              value={departmentId}
              onChange={(e) => resetPage(setDepartmentId)(e.target.value)}
            >
              <MenuItem value="">All departments</MenuItem>
              {options.data?.departments.map((d) => (
                <MenuItem key={d.id} value={d.id}>
                  {d.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
            <TextField
              select
              label="Status"
              value={status}
              onChange={(e) => resetPage(setStatus)(e.target.value as EmployeeStatus | '')}
            >
              <MenuItem value="">All statuses</MenuItem>
              {EMPLOYEE_STATUSES.map((s) => (
                <MenuItem key={s.value} value={s.value}>
                  {s.label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
            <TextField
              select
              label="Employment type"
              value={employmentType}
              onChange={(e) => resetPage(setEmploymentType)(e.target.value as EmploymentType | '')}
            >
              <MenuItem value="">All types</MenuItem>
              {EMPLOYMENT_TYPES.map((s) => (
                <MenuItem key={s.value} value={s.value}>
                  {s.label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
        {error && (
          <Box sx={{ px: 2, pb: 2 }}>
            <ErrorState error={error} onRetry={() => refetch()} />
          </Box>
        )}
        <DataTable
          caption="Employees"
          columns={columns}
          data={data?.employees.items ?? []}
          loading={loading}
          total={data?.employees.total ?? 0}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(0);
          }}
          sorting={sorting}
          onSortingChange={(s) => {
            setSorting(s);
            setPage(0);
          }}
          getRowId={(r) => r.id}
          emptyText="Try a different search or filter."
        />
      </Card>
    </>
  );
}
