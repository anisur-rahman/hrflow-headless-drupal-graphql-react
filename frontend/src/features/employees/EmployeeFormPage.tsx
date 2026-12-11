import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery } from '@apollo/client';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { EmployeeQuery, EmployeesQuery, OrganizationOptionsQuery } from '@/graphql/queries/employees';
import { CreateEmployeeMutation, UpdateEmployeeMutation } from '@/graphql/mutations';
import type { EmployeeInput } from '@/graphql/generated/graphql';
import { PageHeader } from '@/components/common/PageHeader';
import { CardSkeleton } from '@/components/common/States';
import { FormSelect, FormTextField } from '@/components/forms/FormFields';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { errorMessage, fieldErrors } from '@/utils/errors';
import { toast } from '@/stores/toastStore';
import { EMPLOYEE_STATUSES, EMPLOYMENT_TYPES } from './labels';
import { emptyEmployee, employeeSchema, SERVER_FIELD_MAP, type EmployeeFormValues } from './employeeSchema';

export default function EmployeeFormPage() {
  const { id } = useParams();
  const editing = !!id;
  const navigate = useNavigate();
  const options = useQuery(OrganizationOptionsQuery);
  const existing = useQuery(EmployeeQuery, { variables: { id: id ?? '' }, skip: !editing });
  const [create] = useMutation(CreateEmployeeMutation, { refetchQueries: ['Employees'] });
  const [update] = useMutation(UpdateEmployeeMutation);
  const [formError, setFormError] = useState<string | null>(null);
  const [managerSearch, setManagerSearch] = useState('');
  const managerTerm = useDebouncedValue(managerSearch);
  const managers = useQuery(EmployeesQuery, {
    variables: { filter: { search: managerTerm || undefined, status: 'ACTIVE' }, limit: 15 },
  });
  const [managerOption, setManagerOption] = useState<{ id: string; fullName: string } | null>(null);

  const { control, handleSubmit, reset, setError, setValue, formState } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: emptyEmployee,
  });

  const employee = existing.data?.employee;
  useEffect(() => {
    if (employee) {
      reset({
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        phone: employee.phone ?? '',
        dateOfBirth: employee.dateOfBirth ?? '',
        gender: employee.gender ?? '',
        hireDate: employee.hireDate,
        employmentType: employee.employmentType,
        status: employee.status,
        departmentId: employee.department?.id ?? '',
        positionId: employee.position?.id ?? '',
        locationId: employee.location?.id ?? '',
        managerId: employee.manager?.id ?? '',
        salary: employee.salary != null ? String(employee.salary) : '',
      });
      setManagerOption(employee.manager ?? null);
    }
  }, [employee, reset]);

  // Dependent dropdown: positions filtered by the selected department.
  const departmentId = useWatch({ control, name: 'departmentId' });
  const positions = useMemo(
    () => (options.data?.positions ?? []).filter((p) => !departmentId || p.department?.id === departmentId),
    [options.data, departmentId],
  );

  const onSubmit = async (values: EmployeeFormValues) => {
    setFormError(null);
    const input: EmployeeInput = {
      ...values,
      phone: values.phone || null,
      dateOfBirth: values.dateOfBirth || null,
      gender: values.gender || null,
      locationId: values.locationId || null,
      managerId: values.managerId || null,
      salary: values.salary === '' ? null : Number(values.salary),
    };
    try {
      if (editing && id) {
        await update({ variables: { id, input } });
        toast.success('Employee updated.');
        navigate(`/employees/${id}`);
      } else {
        const result = await create({ variables: { input } });
        toast.success(`${result.data?.createEmployee.fullName} was added.`);
        navigate(`/employees/${result.data?.createEmployee.id}`);
      }
    } catch (e) {
      const errors = fieldErrors(e);
      Object.entries(errors).forEach(([field, message]) => {
        const name = SERVER_FIELD_MAP[field];
        if (name) setError(name, { message });
      });
      setFormError(errorMessage(e));
    }
  };

  if (editing && existing.loading && !employee) return <CardSkeleton height={400} />;

  const title = editing ? `Edit ${employee?.fullName ?? 'employee'}` : 'Add employee';
  return (
    <>
      <PageHeader
        title={title}
        breadcrumbs={[
          { label: 'Employees', to: '/employees' },
          ...(editing && employee ? [{ label: employee.fullName, to: `/employees/${id}` }] : []),
          { label: editing ? 'Edit' : 'New' },
        ]}
      />
      <Card component="form" onSubmit={handleSubmit(onSubmit)} noValidate aria-label={title}>
        <CardContent>
          {formError && (
            <Alert severity="error" sx={{ mb: 2 }} role="alert">
              {formError}
            </Alert>
          )}
          <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
            Personal details
          </Typography>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormTextField
                control={control}
                name="firstName"
                label="First name"
                required
                autoComplete="off"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormTextField
                control={control}
                name="lastName"
                label="Last name"
                required
                autoComplete="off"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormTextField control={control} name="email" label="Work email" type="email" required />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormTextField control={control} name="phone" label="Phone" type="tel" />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormTextField control={control} name="dateOfBirth" label="Date of birth" type="date" />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormTextField control={control} name="gender" label="Gender (optional)" />
            </Grid>
          </Grid>
          <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
            Job details
          </Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormSelect
                control={control}
                name="departmentId"
                label="Department"
                required
                options={(options.data?.departments ?? []).map((d) => ({ value: d.id, label: d.name }))}
                onChange={(e) => {
                  setValue('departmentId', e.target.value, { shouldValidate: true });
                  setValue('positionId', '');
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormSelect
                control={control}
                name="positionId"
                label="Position"
                required
                disabled={!departmentId}
                helperText={!departmentId ? 'Choose a department first.' : undefined}
                options={positions.map((p) => ({ value: p.id, label: p.title }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormSelect
                control={control}
                name="locationId"
                label="Office location"
                emptyLabel="None"
                options={(options.data?.locations ?? []).map((l) => ({ value: l.id, label: l.name }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Autocomplete
                options={managers.data?.employees.items ?? []}
                value={managerOption}
                getOptionLabel={(o) => o.fullName}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                filterOptions={(x) => x.filter((o) => o.id !== id)}
                onInputChange={(_, v) => setManagerSearch(v)}
                onChange={(_, option) => {
                  setManagerOption(option);
                  setValue('managerId', option?.id ?? '', { shouldDirty: true });
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Manager"
                    error={!!formState.errors.managerId}
                    helperText={formState.errors.managerId?.message ?? 'Search by name'}
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <FormTextField control={control} name="hireDate" label="Hire date" type="date" required />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <FormSelect
                control={control}
                name="employmentType"
                label="Employment type"
                options={EMPLOYMENT_TYPES}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <FormSelect control={control} name="status" label="Status" options={EMPLOYEE_STATUSES} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormTextField
                control={control}
                name="salary"
                label="Annual salary (USD)"
                inputMode="decimal"
                helperText="Visible only to authorized HR staff."
              />
            </Grid>
          </Grid>
          <Box sx={{ mt: 3 }}>
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
              <Button onClick={() => navigate(-1)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={formState.isSubmitting}>
                {formState.isSubmitting ? 'Saving…' : editing ? 'Save changes' : 'Create employee'}
              </Button>
            </Stack>
          </Box>
        </CardContent>
      </Card>
    </>
  );
}
