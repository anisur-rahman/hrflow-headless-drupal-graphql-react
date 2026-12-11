import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Box,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { Pencil, Plus, UserPlus } from 'lucide-react';
import { JobPostingsQuery } from '@/graphql/queries/recruitment';
import { OrganizationOptionsQuery } from '@/graphql/queries/employees';
import {
  CreateJobPostingMutation,
  SubmitApplicationMutation,
  UpdateJobPostingMutation,
} from '@/graphql/mutations';
import type { JobPostingsQuery as JobPostingsQueryType, JobStatus } from '@/graphql/generated/graphql';
import { DataTable } from '@/components/tables/DataTable';
import { StatusChip } from '@/components/common/StatusChip';
import { ErrorState } from '@/components/common/States';
import { FormSelect, FormTextField } from '@/components/forms/FormFields';
import { FileUpload } from '@/components/upload/FileUpload';
import { useAuth } from '@/features/auth/useAuth';
import { EMPLOYMENT_TYPES } from '@/features/employees/labels';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { UploadedFile } from '@/services/upload';
import { formatCurrency, formatDate } from '@/utils/format';
import { errorMessage } from '@/utils/errors';
import { P } from '@/utils/permissions';
import { toast } from '@/stores/toastStore';
import { jobSchema } from './jobSchema';

type Job = JobPostingsQueryType['jobPostings']['items'][number];

type JobValues = z.input<typeof jobSchema>;

const candidateSchema = z.object({
  candidateName: z.string().trim().min(2, 'Enter the candidate name.'),
  email: z.string().trim().email('Enter a valid email.'),
  phone: z.string(),
  source: z.string(),
  notes: z.string(),
});
type CandidateValues = z.infer<typeof candidateSchema>;

function JobDialog({ job, onClose }: { job: Job | 'new'; onClose: () => void }) {
  const editing = job === 'new' ? null : job;
  const options = useQuery(OrganizationOptionsQuery);
  const [create] = useMutation(CreateJobPostingMutation, { refetchQueries: ['JobPostings'] });
  const [update] = useMutation(UpdateJobPostingMutation, { refetchQueries: ['JobPostings'] });
  const { control, handleSubmit, formState } = useForm<JobValues>({
    resolver: zodResolver(jobSchema),
    defaultValues: {
      title: editing?.title ?? '',
      description: editing?.description ?? '',
      departmentId: editing?.department?.id ?? '',
      locationId: editing?.location?.id ?? '',
      employmentType: editing?.employmentType ?? 'FULL_TIME',
      status: editing?.status ?? 'DRAFT',
      openings: editing?.openings ?? 1,
      closingDate: editing?.closingDate ?? '',
      salaryMin: editing?.salaryMin != null ? String(editing.salaryMin) : '',
      salaryMax: editing?.salaryMax != null ? String(editing.salaryMax) : '',
    },
  });

  const submit = handleSubmit(async (raw) => {
    const v = jobSchema.parse(raw);
    const input = {
      title: v.title,
      description: v.description,
      departmentId: v.departmentId,
      locationId: v.locationId || null,
      employmentType: v.employmentType,
      status: v.status,
      openings: v.openings,
      closingDate: v.closingDate || null,
      salaryMin: v.salaryMin ? Number(v.salaryMin) : null,
      salaryMax: v.salaryMax ? Number(v.salaryMax) : null,
    };
    try {
      if (editing) await update({ variables: { id: editing.id, input } });
      else await create({ variables: { input } });
      toast.success('Job posting saved.');
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  });

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth aria-labelledby="job-title">
      <DialogTitle id="job-title">{editing ? `Edit ${editing.title}` : 'New job posting'}</DialogTitle>
      <DialogContent>
        <Grid
          container
          spacing={2}
          sx={{ pt: 1 }}
          component="form"
          id="job-form"
          onSubmit={submit}
          noValidate
        >
          <Grid size={12}>
            <FormTextField control={control} name="title" label="Title" required />
          </Grid>
          <Grid size={12}>
            <FormTextField
              control={control}
              name="description"
              label="Description"
              multiline
              minRows={4}
              required
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormSelect
              control={control}
              name="departmentId"
              label="Department"
              required
              options={(options.data?.departments ?? []).map((d) => ({ value: d.id, label: d.name }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormSelect
              control={control}
              name="locationId"
              label="Location"
              emptyLabel="Any / remote"
              options={(options.data?.locations ?? []).map((l) => ({ value: l.id, label: l.name }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormSelect
              control={control}
              name="employmentType"
              label="Employment type"
              options={EMPLOYMENT_TYPES}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <FormSelect
              control={control}
              name="status"
              label="Status"
              options={[
                { value: 'DRAFT', label: 'Draft' },
                { value: 'OPEN', label: 'Open' },
                { value: 'CLOSED', label: 'Closed' },
              ]}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <FormTextField control={control} name="openings" label="Openings" type="number" />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormTextField control={control} name="closingDate" label="Closing date" type="date" />
          </Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <FormTextField control={control} name="salaryMin" label="Salary min (USD)" inputMode="numeric" />
          </Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <FormTextField control={control} name="salaryMax" label="Salary max (USD)" inputMode="numeric" />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" form="job-form" variant="contained" disabled={formState.isSubmitting}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function CandidateDialog({ job, onClose }: { job: Job; onClose: () => void }) {
  const [resume, setResume] = useState<UploadedFile | null>(null);
  const [submitApplication] = useMutation(SubmitApplicationMutation, {
    refetchQueries: ['JobPostings', 'JobApplications'],
  });
  const { control, handleSubmit, formState } = useForm<CandidateValues>({
    resolver: zodResolver(candidateSchema),
    defaultValues: { candidateName: '', email: '', phone: '', source: 'Referral', notes: '' },
  });
  const submit = handleSubmit(async (v) => {
    try {
      await submitApplication({
        variables: { input: { ...v, jobId: job.id, resumeFileId: resume?.id ?? null } },
      });
      toast.success(`${v.candidateName} added to ${job.title}.`);
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  });
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="cand-title">
      <DialogTitle id="cand-title">Add candidate to {job.title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }} component="form" id="cand-form" onSubmit={submit} noValidate>
          <FormTextField control={control} name="candidateName" label="Candidate name" required />
          <FormTextField control={control} name="email" label="Email" type="email" required />
          <FormTextField control={control} name="phone" label="Phone" />
          <FormTextField control={control} name="source" label="Source" />
          <FormTextField control={control} name="notes" label="Notes" multiline minRows={2} />
          <FileUpload label="Resume" value={resume} onChange={setResume} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" form="cand-form" variant="contained" disabled={formState.isSubmitting}>
          Add candidate
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function JobsTab() {
  const { can } = useAuth();
  const manage = can(P.manageRecruitment);
  const [status, setStatus] = useState<JobStatus | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const term = useDebouncedValue(search);
  const [editing, setEditing] = useState<Job | 'new' | null>(null);
  const [candidateFor, setCandidateFor] = useState<Job | null>(null);
  const { data, loading, error, refetch } = useQuery(JobPostingsQuery, {
    variables: { status: status || undefined, search: term || undefined, offset: page * 25, limit: 25 },
  });

  const columns = useMemo<ColumnDef<Job, unknown>[]>(
    () => [
      {
        header: 'Job',
        cell: ({ row }) => (
          <Box>
            <strong>{row.original.title}</strong>
            <Box sx={{ color: 'text.secondary', fontSize: 12 }}>{row.original.reference}</Box>
          </Box>
        ),
      },
      { header: 'Department', cell: ({ row }) => row.original.department?.name ?? '—' },
      { header: 'Location', cell: ({ row }) => row.original.location?.name ?? 'Any' },
      {
        header: 'Salary',
        cell: ({ row }) =>
          row.original.salaryMin
            ? `${formatCurrency(row.original.salaryMin)} – ${formatCurrency(row.original.salaryMax)}`
            : '—',
      },
      { header: 'Closes', cell: ({ row }) => formatDate(row.original.closingDate) },
      { header: 'Applicants', cell: ({ row }) => row.original.applicationCount },
      { header: 'Status', cell: ({ row }) => <StatusChip status={row.original.status} /> },
      ...(manage
        ? [
            {
              id: 'actions',
              header: 'Actions',
              cell: ({ row }: { row: { original: Job } }) => (
                <Stack direction="row" spacing={0.5}>
                  <Button
                    size="small"
                    startIcon={<Pencil size={14} />}
                    onClick={() => setEditing(row.original)}
                    aria-label={`Edit ${row.original.title}`}
                  >
                    Edit
                  </Button>
                  {row.original.status === 'OPEN' && (
                    <Button
                      size="small"
                      startIcon={<UserPlus size={14} />}
                      onClick={() => setCandidateFor(row.original)}
                      aria-label={`Add candidate to ${row.original.title}`}
                    >
                      Candidate
                    </Button>
                  )}
                </Stack>
              ),
            } as ColumnDef<Job, unknown>,
          ]
        : []),
    ],
    [manage],
  );

  return (
    <>
      <Card>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ p: 2 }}>
          <TextField
            label="Search jobs"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
          {manage && (
            <TextField
              select
              label="Status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as JobStatus | '');
                setPage(0);
              }}
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="OPEN">Open</MenuItem>
              <MenuItem value="DRAFT">Draft</MenuItem>
              <MenuItem value="CLOSED">Closed</MenuItem>
            </TextField>
          )}
          {manage && (
            <Button
              variant="contained"
              startIcon={<Plus size={18} />}
              onClick={() => setEditing('new')}
              sx={{ flexShrink: 0 }}
            >
              New job
            </Button>
          )}
        </Stack>
        {error && <ErrorState error={error} onRetry={() => refetch()} />}
        <DataTable
          caption="Job postings"
          columns={columns}
          data={data?.jobPostings.items ?? []}
          loading={loading}
          total={data?.jobPostings.total ?? 0}
          page={page}
          pageSize={25}
          onPageChange={setPage}
        />
      </Card>
      {editing && <JobDialog job={editing} onClose={() => setEditing(null)} />}
      {candidateFor && <CandidateDialog job={candidateFor} onClose={() => setCandidateFor(null)} />}
    </>
  );
}
