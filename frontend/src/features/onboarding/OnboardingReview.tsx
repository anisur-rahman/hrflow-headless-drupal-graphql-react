import { Box, Button, Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import { Pencil } from 'lucide-react';
import type { OnboardingOptionsQuery } from '@/graphql/generated/graphql';
import { humanize } from '@/utils/format';
import { STEP_TITLES, type OnboardingData } from './schemas';

function value(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (Array.isArray(v)) return v.length ? `${v.length} item(s)` : 'None';
  if (typeof v === 'object' && 'name' in (v as object)) return String((v as { name: string }).name);
  return String(v);
}

const LABELS: Record<string, string> = {
  departmentId: 'Department',
  positionId: 'Position',
  locationId: 'Office location',
  medicalPlanId: 'Medical plan',
  dentalPlanId: 'Dental plan',
  visionPlanId: 'Vision plan',
};

const HIDDEN = new Set(['identificationFileId', 'taxFormFileId', 'certificationFileId']);

function resolve(key: string, raw: unknown, options?: OnboardingOptionsQuery): string {
  if (typeof raw === 'string' && raw) {
    const maps: Record<string, { id: string; label: string }[]> = {
      departmentId: (options?.departments ?? []).map((d) => ({ id: d.id, label: d.name })),
      positionId: (options?.positions ?? []).map((p) => ({ id: p.id, label: p.title })),
      locationId: (options?.locations ?? []).map((l) => ({ id: l.id, label: l.name })),
      medicalPlanId: (options?.benefitsPlans ?? []).map((p) => ({ id: p.id, label: p.name })),
      dentalPlanId: (options?.benefitsPlans ?? []).map((p) => ({ id: p.id, label: p.name })),
      visionPlanId: (options?.benefitsPlans ?? []).map((p) => ({ id: p.id, label: p.name })),
    };
    const match = maps[key]?.find((o) => o.id === raw);
    if (match) return match.label;
  }
  return value(raw);
}

/** Read-only summary of all steps with links back to edit them. */
export function OnboardingReview({
  data,
  options,
  onEdit,
}: {
  data: OnboardingData;
  options?: OnboardingOptionsQuery;
  onEdit?: (step: number) => void;
}) {
  return (
    <Stack spacing={2}>
      {STEP_TITLES.slice(0, 9).map((title, index) => {
        const step = data[String(index + 1)] ?? {};
        const entries = Object.entries(step).filter(([k]) => !HIDDEN.has(k));
        return (
          <Card key={title}>
            <CardContent>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="h4" component="h3">
                  {index + 1}. {title}
                </Typography>
                {onEdit && (
                  <Button
                    size="small"
                    startIcon={<Pencil size={14} />}
                    onClick={() => onEdit(index + 1)}
                    aria-label={`Edit ${title}`}
                  >
                    Edit
                  </Button>
                )}
              </Stack>
              {entries.length === 0 ? (
                <Typography color="text.secondary">Not completed.</Typography>
              ) : (
                <Grid container spacing={1} component="dl" sx={{ m: 0 }}>
                  {entries.map(([key, raw]) => (
                    <Grid key={key} size={{ xs: 12, sm: 6, md: 4 }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary" component="dt">
                          {LABELS[key] ?? humanize(key.replace(/([A-Z])/g, '_$1'))}
                        </Typography>
                        <Typography component="dd" sx={{ m: 0, overflowWrap: 'anywhere' }}>
                          {resolve(key, raw, options)}
                        </Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              )}
            </CardContent>
          </Card>
        );
      })}
    </Stack>
  );
}
