import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
  Menu,
  MenuItem,
  Rating,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { CalendarClock, FileDown, MoveRight } from 'lucide-react';
import { JobApplicationsQuery, JobPostingsQuery } from '@/graphql/queries/recruitment';
import { MoveApplicationStageMutation, ScheduleInterviewMutation } from '@/graphql/mutations';
import type { ApplicationStage, JobApplicationFieldsFragment } from '@/graphql/generated/graphql';
import { ErrorState, TableSkeleton } from '@/components/common/States';
import { formatDate, formatDateTime } from '@/utils/format';
import { errorMessage } from '@/utils/errors';
import { toast } from '@/stores/toastStore';
import { canMove, STAGES, TRANSITIONS } from './stages';

type Application = JobApplicationFieldsFragment;

function CandidateCard({
  app,
  onOpen,
  onDragStart,
}: {
  app: Application;
  onOpen: () => void;
  onDragStart: () => void;
}) {
  return (
    <Card
      draggable={TRANSITIONS[app.stage].length > 0 && !app.hirePending}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', app.id);
        onDragStart();
      }}
      sx={{ mb: 1, cursor: 'grab', '&:hover': { borderColor: 'primary.main' } }}
    >
      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Link
          component="button"
          onClick={onOpen}
          sx={{ fontWeight: 600, textAlign: 'left' }}
          underline="hover"
        >
          {app.candidateName}
        </Link>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }} noWrap>
          {app.job.title}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <Rating
            value={app.rating ?? 0}
            readOnly
            size="small"
            aria-label={`Rating ${app.rating ?? 0} of 5`}
          />
          {app.hirePending && <Chip size="small" color="warning" label="Hire pending" />}
          {app.interviewAt && (
            <Chip size="small" icon={<CalendarClock size={12} />} label={formatDate(app.interviewAt)} />
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

export function PipelineBoard() {
  const [jobId, setJobId] = useState('');
  const [selected, setSelected] = useState<Application | null>(null);
  const [dragging, setDragging] = useState<Application | null>(null);
  const [moveAnchor, setMoveAnchor] = useState<HTMLElement | null>(null);
  const [interviewAt, setInterviewAt] = useState('');
  const jobs = useQuery(JobPostingsQuery, { variables: { status: 'OPEN', limit: 100 } });
  const { data, loading, error, refetch } = useQuery(JobApplicationsQuery, {
    variables: { jobId: jobId || undefined, limit: 100 },
  });
  const [move] = useMutation(MoveApplicationStageMutation);
  const [schedule] = useMutation(ScheduleInterviewMutation);
  const applications = data?.jobApplications.items ?? [];

  const moveTo = async (app: Application, stage: ApplicationStage) => {
    if (!canMove(app.stage, stage)) {
      toast.error(`Cannot move from ${app.stage.toLowerCase()} to ${stage.toLowerCase()}.`);
      return;
    }
    try {
      const result = await move({ variables: { id: app.id, stage } });
      const updated = result.data?.moveApplicationStage;
      toast.success(
        updated?.hirePending
          ? 'Hiring approval requested from HR.'
          : `${app.candidateName} moved to ${stage.toLowerCase()}.`,
      );
      if (selected?.id === app.id && updated) setSelected(updated);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <>
      <Card sx={{ p: 2, mb: 2 }}>
        <TextField
          select
          label="Job posting"
          value={jobId}
          onChange={(e) => setJobId(e.target.value)}
          sx={{ maxWidth: 420 }}
        >
          <MenuItem value="">All open jobs</MenuItem>
          {jobs.data?.jobPostings.items.map((j) => (
            <MenuItem key={j.id} value={j.id}>
              {j.title} ({j.reference})
            </MenuItem>
          ))}
        </TextField>
      </Card>
      {error && <ErrorState error={error} onRetry={() => refetch()} />}
      {loading && !data ? (
        <TableSkeleton />
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridAutoFlow: 'column',
            gridAutoColumns: { xs: '85%', sm: '45%', md: 'minmax(220px, 1fr)' },
            gap: 2,
            overflowX: 'auto',
            pb: 1,
          }}
          aria-label="Recruitment pipeline"
        >
          {STAGES.map((stage) => {
            const items = applications.filter((a) => a.stage === stage.value);
            const droppable = dragging && canMove(dragging.stage, stage.value);
            return (
              <Box
                key={stage.value}
                component="section"
                aria-labelledby={`stage-${stage.value}`}
                onDragOver={(e) => droppable && e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragging) moveTo(dragging, stage.value);
                  setDragging(null);
                }}
                sx={{
                  bgcolor: droppable ? 'action.selected' : 'action.hover',
                  borderRadius: 2,
                  p: 1.5,
                  minHeight: 360,
                  outline: droppable ? '2px dashed' : 'none',
                  outlineColor: 'primary.main',
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 1.5 }}>
                  <Typography id={`stage-${stage.value}`} variant="h4" component="h2">
                    {stage.label}
                  </Typography>
                  <Chip size="small" label={items.length} aria-label={`${items.length} candidates`} />
                </Stack>
                {items.map((app) => (
                  <CandidateCard
                    key={app.id}
                    app={app}
                    onOpen={() => setSelected(app)}
                    onDragStart={() => setDragging(app)}
                  />
                ))}
              </Box>
            );
          })}
        </Box>
      )}

      <Dialog
        open={!!selected}
        onClose={() => setSelected(null)}
        maxWidth="sm"
        fullWidth
        aria-labelledby="candidate-title"
      >
        {selected && (
          <>
            <DialogTitle id="candidate-title">{selected.candidateName}</DialogTitle>
            <DialogContent>
              <Stack spacing={1.5}>
                <Typography color="text.secondary">
                  {selected.job.title} · {selected.job.reference}
                </Typography>
                <Typography>
                  <Link href={`mailto:${selected.email}`}>{selected.email}</Link>{' '}
                  {selected.phone && `· ${selected.phone}`}
                </Typography>
                <Typography variant="body2">
                  Source: {selected.source ?? '—'} · Applied {formatDate(selected.appliedAt)}
                </Typography>
                {selected.resumeUrl && (
                  <Button
                    href={selected.resumeUrl}
                    startIcon={<FileDown size={16} />}
                    variant="outlined"
                    sx={{ alignSelf: 'flex-start' }}
                  >
                    Download resume
                  </Button>
                )}
                {selected.notes && <Typography variant="body2">{selected.notes}</Typography>}
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1}
                  sx={{ alignItems: { sm: 'center' } }}
                >
                  <TextField
                    type="datetime-local"
                    label="Interview date and time"
                    value={interviewAt}
                    onChange={(e) => setInterviewAt(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                  <Button
                    variant="outlined"
                    disabled={!interviewAt}
                    onClick={async () => {
                      try {
                        const result = await schedule({
                          variables: { id: selected.id, interviewAt: new Date(interviewAt).toISOString() },
                        });
                        if (result.data) setSelected(result.data.scheduleInterview);
                        toast.success('Interview scheduled.');
                        setInterviewAt('');
                      } catch (e) {
                        toast.error(errorMessage(e));
                      }
                    }}
                  >
                    Schedule
                  </Button>
                </Stack>
                <Typography variant="h4" component="h3" sx={{ pt: 1 }}>
                  Stage history
                </Typography>
                <Box component="ol" sx={{ pl: 2, m: 0 }}>
                  {selected.history.map((h, i) => (
                    <li key={i}>
                      <Typography variant="body2">
                        <strong>{h.stage.toLowerCase()}</strong> · {formatDateTime(h.at)}{' '}
                        {h.note ? `· ${h.note}` : ''}
                      </Typography>
                    </li>
                  ))}
                </Box>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button
                startIcon={<MoveRight size={16} />}
                disabled={!TRANSITIONS[selected.stage].length || selected.hirePending}
                onClick={(e) => setMoveAnchor(e.currentTarget)}
                aria-haspopup="menu"
              >
                Move to…
              </Button>
              <Menu anchorEl={moveAnchor} open={!!moveAnchor} onClose={() => setMoveAnchor(null)}>
                {TRANSITIONS[selected.stage].map((stage) => (
                  <MenuItem
                    key={stage}
                    onClick={() => {
                      setMoveAnchor(null);
                      moveTo(selected, stage);
                    }}
                  >
                    {STAGES.find((s) => s.value === stage)?.label}
                  </MenuItem>
                ))}
              </Menu>
              <Button onClick={() => setSelected(null)}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </>
  );
}
