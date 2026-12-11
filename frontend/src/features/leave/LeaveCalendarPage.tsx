import { useMemo, useState } from 'react';
import { useQuery } from '@apollo/client';
import { Box, Card, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TeamCalendarQuery } from '@/graphql/queries/leave';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, CardSkeleton } from '@/components/common/States';
import { humanize, toIsoDate } from '@/utils/format';

import { monthGrid } from './calendar';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function LeaveCalendarPage() {
  const today = new Date();
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const cells = useMemo(() => monthGrid(cursor.year, cursor.month), [cursor]);
  const from = toIsoDate(cells[0]);
  const to = toIsoDate(cells[cells.length - 1]);
  const { data, loading, error, refetch } = useQuery(TeamCalendarQuery, {
    variables: { from, to, year: cursor.year },
  });
  const holidays = new Map((data?.holidays ?? []).map((h) => [h.date, h.name]));
  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const shift = (delta: number) =>
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

  return (
    <>
      <PageHeader
        title="Team calendar"
        subtitle="Approved and pending leave in your visible organization"
        breadcrumbs={[{ label: 'Leave', to: '/leave' }, { label: 'Calendar' }]}
      />
      {error && <ErrorState error={error} onRetry={() => refetch()} />}
      <Card sx={{ p: 2 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
          <IconButton onClick={() => shift(-1)} aria-label="Previous month">
            <ChevronLeft />
          </IconButton>
          <Typography
            variant="h2"
            component="h2"
            sx={{ minWidth: 200, textAlign: 'center' }}
            aria-live="polite"
          >
            {monthLabel}
          </Typography>
          <IconButton onClick={() => shift(1)} aria-label="Next month">
            <ChevronRight />
          </IconButton>
          <Box sx={{ flex: 1 }} />
          <Chip size="small" color="success" variant="outlined" label="Approved" />
          <Chip size="small" color="warning" variant="outlined" label="Pending" />
        </Stack>
        {loading && !data ? (
          <CardSkeleton height={480} />
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <Box
              role="grid"
              aria-label={`Leave calendar for ${monthLabel}`}
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(110px, 1fr))',
                border: 1,
                borderColor: 'divider',
                borderRadius: 2,
                overflow: 'hidden',
                minWidth: 770,
              }}
            >
              {WEEKDAYS.map((d) => (
                <Box
                  key={d}
                  role="columnheader"
                  sx={{
                    p: 1,
                    fontWeight: 600,
                    fontSize: 13,
                    bgcolor: 'action.hover',
                    borderBottom: 1,
                    borderColor: 'divider',
                  }}
                >
                  {d}
                </Box>
              ))}
              {cells.map((date) => {
                const iso = toIsoDate(date);
                const inMonth = date.getMonth() === cursor.month;
                const weekend = date.getDay() === 0 || date.getDay() === 6;
                const entries = (data?.teamCalendar ?? []).filter(
                  (l) => l.startDate <= iso && l.endDate >= iso,
                );
                const holiday = holidays.get(iso);
                return (
                  <Box
                    key={iso}
                    role="gridcell"
                    aria-label={`${date.toDateString()}${holiday ? `, ${holiday}` : ''}, ${entries.length} on leave`}
                    sx={{
                      minHeight: 104,
                      p: 0.75,
                      borderRight: 1,
                      borderBottom: 1,
                      borderColor: 'divider',
                      bgcolor: weekend ? 'action.hover' : undefined,
                      opacity: inMonth ? 1 : 0.45,
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: iso === toIsoDate(today) ? 800 : 500,
                        color: iso === toIsoDate(today) ? 'primary.main' : undefined,
                      }}
                    >
                      {date.getDate()}
                    </Typography>
                    {holiday && (
                      <Typography variant="caption" color="error" sx={{ display: 'block', lineHeight: 1.2 }}>
                        {holiday}
                      </Typography>
                    )}
                    {!weekend &&
                      !holiday &&
                      entries.slice(0, 3).map((l) => (
                        <Tooltip
                          key={l.id}
                          title={`${l.employee.fullName} · ${humanize(l.leaveType)} · ${humanize(l.status)}`}
                        >
                          <Chip
                            size="small"
                            variant="outlined"
                            color={l.status === 'APPROVED' ? 'success' : 'warning'}
                            label={l.employee.fullName.split(' ')[0]}
                            sx={{ mt: 0.5, maxWidth: '100%', display: 'flex' }}
                          />
                        </Tooltip>
                      ))}
                    {!weekend && !holiday && entries.length > 3 && (
                      <Typography variant="caption" color="text.secondary">
                        +{entries.length - 3} more
                      </Typography>
                    )}
                  </Box>
                );
              })}
            </Box>
          </Box>
        )}
      </Card>
    </>
  );
}
