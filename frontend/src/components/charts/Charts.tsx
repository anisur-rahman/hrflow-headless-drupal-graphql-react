import { useTheme } from '@mui/material';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import { chartColors } from '@/theme/tokens';
import type { Datum } from './ChartCard';

function useChartTheme() {
  const theme = useTheme();
  return {
    axis: theme.palette.text.secondary,
    grid: theme.palette.divider,
    tooltip: {
      contentStyle: {
        background: theme.palette.background.paper,
        border: `1px solid ${theme.palette.divider}`,
        borderRadius: 8,
        color: theme.palette.text.primary,
        fontSize: 13,
      },
    },
    primary: theme.palette.mode === 'light' ? chartColors[0] : '#8fb3f0',
  };
}

export function HorizontalBarChart({ data, valueLabel = 'Value' }: { data: Datum[]; valueLabel?: string }) {
  const t = useChartTheme();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart accessibilityLayer={false} data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid horizontal={false} stroke={t.grid} />
        <XAxis type="number" tick={{ fill: t.axis, fontSize: 12 }} allowDecimals={false} />
        <YAxis type="category" dataKey="label" tick={{ fill: t.axis, fontSize: 12 }} width={140} />
        <Tooltip {...t.tooltip} cursor={{ fill: 'rgba(127,127,127,0.08)' }} />
        <Bar dataKey="value" name={valueLabel} fill={t.primary} radius={[0, 4, 4, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ColumnChart({ data, valueLabel = 'Value' }: { data: Datum[]; valueLabel?: string }) {
  const t = useChartTheme();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart accessibilityLayer={false} data={data} margin={{ left: -16, right: 8 }}>
        <CartesianGrid vertical={false} stroke={t.grid} />
        <XAxis dataKey="label" tick={{ fill: t.axis, fontSize: 12 }} />
        <YAxis tick={{ fill: t.axis, fontSize: 12 }} allowDecimals={false} />
        <Tooltip {...t.tooltip} cursor={{ fill: 'rgba(127,127,127,0.08)' }} />
        <Bar dataKey="value" name={valueLabel} radius={[4, 4, 0, 0]} maxBarSize={40}>
          {data.map((d, i) => (
            <Cell key={d.label} fill={chartColors[i % chartColors.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TrendChart({ data, valueLabel = 'Value' }: { data: Datum[]; valueLabel?: string }) {
  const t = useChartTheme();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart accessibilityLayer={false} data={data} margin={{ left: -16, right: 8 }}>
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={t.primary} stopOpacity={0.3} />
            <stop offset="100%" stopColor={t.primary} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={t.grid} />
        <XAxis dataKey="label" tick={{ fill: t.axis, fontSize: 12 }} />
        <YAxis tick={{ fill: t.axis, fontSize: 12 }} allowDecimals={false} />
        <Tooltip {...t.tooltip} />
        <Area
          type="monotone"
          dataKey="value"
          name={valueLabel}
          stroke={t.primary}
          strokeWidth={2}
          fill="url(#trendFill)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({ data }: { data: Datum[] }) {
  const t = useChartTheme();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart accessibilityLayer={false}>
        <Pie data={data} dataKey="value" nameKey="label" innerRadius="55%" outerRadius="80%" paddingAngle={2}>
          {data.map((d, i) => (
            <Cell key={d.label} fill={chartColors[i % chartColors.length]} />
          ))}
        </Pie>
        <Tooltip {...t.tooltip} />
        <Legend wrapperStyle={{ fontSize: 12, color: t.axis }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
