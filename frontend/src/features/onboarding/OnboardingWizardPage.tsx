import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery } from '@apollo/client';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Stack,
  Step,
  StepButton,
  Stepper,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { ArrowLeft, ArrowRight, Save, Send } from 'lucide-react';
import { OnboardingOptionsQuery, OnboardingProgressQuery } from '@/graphql/queries/onboarding';
import { SaveOnboardingDraftMutation, SubmitOnboardingMutation } from '@/graphql/mutations';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusChip } from '@/components/common/StatusChip';
import { CardSkeleton, EmptyState, ErrorState } from '@/components/common/States';
import { formatDateTime } from '@/utils/format';
import { errorMessage, fieldErrors } from '@/utils/errors';
import { toast } from '@/stores/toastStore';
import { STEP_COMPONENTS } from './stepRegistry';
import { OnboardingReview } from './OnboardingReview';
import { STEP_TITLES, step8ToServer, step8Schema, type OnboardingData } from './schemas';

const AUTOSAVE_MS = 2500;
const SERVER_ALIASES: Record<string, string> = {
  identificationFileId: 'identification',
  taxFormFileId: 'taxForm',
};

export default function OnboardingWizardPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('lg'));
  const { data, loading, error, refetch } = useQuery(OnboardingProgressQuery, { variables: { id } });
  const options = useQuery(OnboardingOptionsQuery);
  const [saveDraft] = useMutation(SaveOnboardingDraftMutation);
  const [submit, submitState] = useMutation(SubmitOnboardingMutation);
  const application = data?.onboardingProgress;

  const [step, setStep] = useState<number | null>(null);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [submitErrors, setSubmitErrors] = useState<Record<string, string>>({});
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [saving, setSaving] = useState(false);
  const formRef = useRef<UseFormReturn<FieldValues> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [formVersion, setFormVersion] = useState(0);

  const appData = useMemo<OnboardingData>(
    () => (application ? JSON.parse(application.data || '{}') : {}),
    [application],
  );
  const editable = application?.status === 'DRAFT' || application?.status === 'REJECTED';
  const current = step ?? (application ? Math.min(application.currentStep, 10) : 1);
  const expectedName =
    `${(appData['1']?.firstName as string) ?? ''} ${(appData['1']?.lastName as string) ?? ''}`.trim();

  const onReady = useCallback((form: UseFormReturn<FieldValues>) => {
    formRef.current = form;
    setFormVersion((v) => v + 1);
  }, []);

  /** Reads the active form and converts it to the server representation. */
  const stepPayload = useCallback(() => {
    const values = formRef.current?.getValues() ?? {};
    if (current === 8) return step8ToServer(values as Parameters<typeof step8ToServer>[0]);
    return values;
  }, [current]);

  const persist = useCallback(
    async (validate: boolean) => {
      if (!application || current > 9) return true;
      setSaving(true);
      try {
        await saveDraft({
          variables: { id: application.id, step: current, data: JSON.stringify(stepPayload()), validate },
        });
        setSavedAt(new Date());
        setServerErrors({});
        return true;
      } catch (e) {
        const errors = fieldErrors(e);
        if (Object.keys(errors).length) {
          setServerErrors(
            Object.fromEntries(Object.entries(errors).map(([k, v]) => [SERVER_ALIASES[k] ?? k, v])),
          );
        } else if (validate) {
          toast.error(errorMessage(e));
        }
        return false;
      } finally {
        setSaving(false);
      }
    },
    [application, current, saveDraft, stepPayload],
  );

  // Autosave: persist partial input a few seconds after the user stops typing.
  useEffect(() => {
    const form = formRef.current;
    if (!form || !editable || current > 9) return;
    const subscription = form.watch(() => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => persist(false), AUTOSAVE_MS);
    });
    return () => {
      subscription.unsubscribe();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [formVersion, editable, current, persist]);

  const goTo = async (target: number) => {
    if (timer.current) clearTimeout(timer.current);
    if (editable && current <= 9) await persist(false);
    await refetch();
    setServerErrors({});
    setStep(target);
    window.scrollTo({ top: 0 });
  };

  const next = async () => {
    const form = formRef.current;
    if (timer.current) clearTimeout(timer.current);
    if (form && !(await form.trigger())) {
      const first = Object.keys(form.formState.errors)[0];
      if (first) form.setFocus(first);
      toast.error('Please fix the highlighted fields.');
      return;
    }
    if (await persist(true)) {
      await refetch();
      setStep(current + 1);
      window.scrollTo({ top: 0 });
    }
  };

  const doSubmit = async () => {
    if (!application) return;
    setSubmitErrors({});
    try {
      await submit({ variables: { id: application.id } });
      toast.success(`Onboarding submitted. Tracking number ${application.trackingNumber}.`);
      setStep(null);
      refetch();
    } catch (e) {
      setSubmitErrors(fieldErrors(e));
      toast.error(errorMessage(e));
    }
  };

  if (loading && !application) return <CardSkeleton height={420} />;
  if (error && !application) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!application) return <EmptyState title="Onboarding not found" />;

  const completed = new Set(application.completedSteps);
  const furthest = Math.max(application.currentStep, ...application.completedSteps.map((s) => s + 1));
  const StepComponent = current <= 9 ? STEP_COMPONENTS[current - 1] : null;
  const stepDefaults = (() => {
    const raw = appData[String(current)] ?? {};
    if (current === 8) {
      const parsed = step8Schema.partial().safeParse(raw);
      return parsed.success ? parsed.data : {};
    }
    return raw;
  })();

  return (
    <>
      <PageHeader
        title={`Onboarding – ${application.employee.fullName}`}
        subtitle={
          <>
            Tracking number <strong>{application.trackingNumber}</strong> ·{' '}
            <StatusChip status={application.status} />
          </>
        }
        breadcrumbs={[{ label: 'Onboarding', to: '/onboarding' }, { label: application.trackingNumber }]}
      />

      {!editable ? (
        <Stack spacing={2}>
          <Alert severity={application.status === 'APPROVED' ? 'success' : 'info'}>
            <AlertTitle>
              {application.status === 'APPROVED' ? 'Onboarding approved' : 'Submitted for review'}
            </AlertTitle>
            Submitted {formatDateTime(application.submittedAt)}.
            {application.approval &&
              ` Approval: ${application.approval.status.toLowerCase()} (level ${application.approval.currentLevel} of ${application.approval.totalLevels}).`}
          </Alert>
          {application.approval && application.approval.history.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
                  Approval history
                </Typography>
                <Box component="ol" sx={{ pl: 2, m: 0 }}>
                  {application.approval.history.map((h, i) => (
                    <li key={i}>
                      <Typography variant="body2">
                        {formatDateTime(h.at)} · <strong>{h.action}</strong> by {h.actor} (level {h.level})
                        {h.comment ? ` – ${h.comment}` : ''}
                      </Typography>
                    </li>
                  ))}
                </Box>
              </CardContent>
            </Card>
          )}
          <OnboardingReview data={appData} options={options.data} />
        </Stack>
      ) : (
        <>
          {application.status === 'REJECTED' && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Your onboarding was returned for changes. Update the information and submit again.
            </Alert>
          )}
          <Card sx={{ mb: 2 }}>
            <CardContent>
              {wide ? (
                <Stepper nonLinear activeStep={current - 1} alternativeLabel>
                  {STEP_TITLES.map((title, i) => (
                    <Step key={title} completed={completed.has(i + 1)}>
                      <StepButton
                        onClick={() => goTo(i + 1)}
                        disabled={i + 1 > furthest}
                        aria-current={current === i + 1 ? 'step' : undefined}
                      >
                        {title}
                      </StepButton>
                    </Step>
                  ))}
                </Stepper>
              ) : (
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Step {current} of 10
                  </Typography>
                  <Typography variant="h3" component="p">
                    {STEP_TITLES[current - 1]}
                  </Typography>
                </Box>
              )}
              <LinearProgress
                variant="determinate"
                value={(completed.size / 10) * 100}
                sx={{ mt: 2, height: 6, borderRadius: 3 }}
                aria-label={`${completed.size} of 10 steps completed`}
              />
            </CardContent>
          </Card>

          <Card component="section" aria-labelledby="step-title">
            <CardContent>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography id="step-title" variant="h2">
                  {current}. {STEP_TITLES[current - 1]}
                </Typography>
                <Box role="status" aria-live="polite">
                  {saving ? (
                    <Chip size="small" label="Saving…" />
                  ) : savedAt ? (
                    <Chip
                      size="small"
                      variant="outlined"
                      label={`Saved ${savedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`}
                    />
                  ) : null}
                </Box>
              </Stack>

              {StepComponent ? (
                <StepComponent
                  key={current}
                  defaults={stepDefaults}
                  options={options.data}
                  expectedName={expectedName}
                  serverErrors={serverErrors}
                  onReady={onReady}
                />
              ) : (
                <>
                  {Object.keys(submitErrors).length > 0 && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                      <AlertTitle>Some steps need attention</AlertTitle>
                      <Box component="ul" sx={{ m: 0, pl: 2 }}>
                        {Object.entries(submitErrors).map(([k, v]) => (
                          <li key={k}>{v}</li>
                        ))}
                      </Box>
                    </Alert>
                  )}
                  <OnboardingReview data={appData} options={options.data} onEdit={(s) => goTo(s)} />
                </>
              )}

              <Stack
                direction={{ xs: 'column-reverse', sm: 'row' }}
                spacing={1}
                sx={{ justifyContent: 'space-between', mt: 3 }}
              >
                <Button
                  startIcon={<ArrowLeft size={18} />}
                  disabled={current === 1}
                  onClick={() => goTo(current - 1)}
                >
                  Back
                </Button>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                  {current <= 9 && (
                    <Button
                      variant="outlined"
                      startIcon={<Save size={18} />}
                      onClick={async () => {
                        if (await persist(false)) {
                          toast.success('Progress saved. You can resume any time.');
                          navigate('/onboarding');
                        }
                      }}
                    >
                      Save &amp; exit
                    </Button>
                  )}
                  {current <= 9 ? (
                    <Button
                      variant="contained"
                      endIcon={<ArrowRight size={18} />}
                      onClick={next}
                      disabled={saving}
                    >
                      {current === 9 ? 'Review' : 'Save & continue'}
                    </Button>
                  ) : (
                    <Button
                      variant="contained"
                      startIcon={<Send size={18} />}
                      onClick={doSubmit}
                      disabled={submitState.loading || completed.size < 9}
                    >
                      Submit onboarding
                    </Button>
                  )}
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
