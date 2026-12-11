import type { ReactNode } from 'react';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import { visuallyHidden } from '@mui/utils';

export interface Datum {
  label: string;
  value: number;
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  /** Data rendered as a visually hidden table for screen reader users. */
  data: Datum[];
  valueLabel?: string;
  action?: ReactNode;
  children: ReactNode;
  height?: number;
}

/**
 * Card wrapper for charts. The chart itself is decorative for assistive
 * technology (aria-hidden); the same data is exposed as a table.
 */
export function ChartCard({
  title,
  subtitle,
  data,
  valueLabel = 'Value',
  action,
  children,
  height = 260,
}: ChartCardProps) {
  return (
    <Card sx={{ height: '100%' }} component="figure" style={{ margin: 0 }}>
      <CardContent>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box component="figcaption">
            <Typography variant="h3" component="h2">
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
          {action}
        </Stack>
        <Box sx={{ height }} aria-hidden>
          {children}
        </Box>
        <table style={visuallyHidden as React.CSSProperties}>
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col">{valueLabel}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label}>
                <th scope="row">{d.label}</th>
                <td>{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
