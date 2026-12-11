import { useQuery } from '@apollo/client';
import { Box, Button, Chip, Grid } from '@mui/material';
import { Download, Printer } from 'lucide-react';
import { WorkforceReportsQuery } from '@/graphql/queries/reports';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { CardSkeleton, ErrorState } from '@/components/common/States';
import { ChartCard, type Datum } from '@/components/charts/ChartCard';
import { ColumnChart, DonutChart, HorizontalBarChart, TrendChart } from '@/components/charts/Charts';
import { downloadCsv } from '@/utils/csv';
import { humanize } from '@/utils/format';

export default function ReportsPage() {
  const { data, loading, error, refetch } = useQuery(WorkforceReportsQuery);
  const r = data?.workforceReports;
  if (loading && !r) return <CardSkeleton height={480} />;
  if (error && !r) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!r) return null;

  const label = (d: Datum[]) => d.map((x) => ({ ...x, label: humanize(x.label) }));
  const sections: { title: string; data: Datum[] }[] = [
    { title: 'Headcount by department', data: r.headcountByDepartment },
    { title: 'Headcount by location', data: r.headcountByLocation },
    { title: 'Employment types', data: label(r.employmentTypes) },
    { title: 'Gender distribution', data: r.genderDistribution },
    { title: 'Age bands', data: r.ageBands },
    { title: 'Hires by month', data: r.hiresByMonth },
    { title: 'Terminations by month', data: r.terminationsByMonth },
    { title: 'Leave utilization (days)', data: label(r.leaveUtilization) },
    { title: 'Recruitment funnel', data: label(r.recruitmentFunnel) },
    { title: 'Onboarding status', data: label(r.onboardingStatus) },
  ];

  const exportAll = () =>
    downloadCsv(
      'workforce-report.csv',
      sections.flatMap((s) => s.data.map((d) => ({ report: s.title, ...d }))),
      [
        { header: 'Report', value: (row) => row.report },
        { header: 'Category', value: (row) => row.label },
        { header: 'Value', value: (row) => row.value },
      ],
    );

  return (
    <>
      <PageHeader
        title="Workforce reports"
        subtitle={
          <>
            Synthetic demonstration data{' '}
            <Chip size="small" label={r.scope === 'TEAM' ? 'Your team' : 'Organization'} sx={{ ml: 1 }} />
          </>
        }
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Reports' }]}
        actions={
          <>
            <Button variant="outlined" startIcon={<Download size={18} />} onClick={exportAll}>
              Export CSV
            </Button>
            <Button variant="outlined" startIcon={<Printer size={18} />} onClick={() => window.print()}>
              Print / PDF
            </Button>
          </>
        }
      />
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <StatCard label="Headcount" value={r.headcount} />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <StatCard label="Turnover (12 months)" value={`${r.turnoverRate}%`} />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <StatCard label="Hires (12 months)" value={r.hiresByMonth.reduce((s, d) => s + d.value, 0)} />
        </Grid>
      </Grid>
      <Grid
        container
        spacing={2}
        sx={{ '@media print': { display: 'block', '& > *': { breakInside: 'avoid', mb: 2 } } }}
      >
        <Grid size={{ xs: 12, lg: 6 }}>
          <ChartCard
            title="Headcount by department"
            data={r.headcountByDepartment}
            valueLabel="Employees"
            height={360}
          >
            <HorizontalBarChart data={r.headcountByDepartment} valueLabel="Employees" />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <ChartCard
            title="Headcount by location"
            data={r.headcountByLocation}
            valueLabel="Employees"
            height={360}
          >
            <HorizontalBarChart data={r.headcountByLocation} valueLabel="Employees" />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <ChartCard title="Employment types" data={label(r.employmentTypes)}>
            <DonutChart data={label(r.employmentTypes)} />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <ChartCard title="Gender distribution" subtitle="Synthetic data" data={r.genderDistribution}>
            <DonutChart data={r.genderDistribution} />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <ChartCard title="Age bands" data={r.ageBands} valueLabel="Employees">
            <ColumnChart data={r.ageBands} valueLabel="Employees" />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <ChartCard title="Hires by month" data={r.hiresByMonth} valueLabel="Hires">
            <TrendChart
              data={r.hiresByMonth.map((d) => ({ ...d, label: d.label.slice(5) }))}
              valueLabel="Hires"
            />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <ChartCard title="Terminations by month" data={r.terminationsByMonth} valueLabel="Terminations">
            <TrendChart
              data={r.terminationsByMonth.map((d) => ({ ...d, label: d.label.slice(5) }))}
              valueLabel="Terminations"
            />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <ChartCard
            title="Leave utilization"
            subtitle="Approved days this year"
            data={label(r.leaveUtilization)}
            valueLabel="Days"
          >
            <ColumnChart data={label(r.leaveUtilization)} valueLabel="Days" />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <ChartCard title="Recruitment funnel" data={label(r.recruitmentFunnel)} valueLabel="Candidates">
            <ColumnChart data={label(r.recruitmentFunnel)} valueLabel="Candidates" />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <ChartCard title="Onboarding completion" data={label(r.onboardingStatus)}>
            <DonutChart data={label(r.onboardingStatus)} />
          </ChartCard>
        </Grid>
      </Grid>
      <Box sx={{ display: 'none', '@media print': { display: 'block', mt: 2 } }}>
        Generated {new Date().toLocaleString()} · HRFlow
      </Box>
    </>
  );
}
