import { useNavigate } from 'react-router';
import { Tab, Tabs } from '@mui/material';
import { PageHeader } from '@/components/common/PageHeader';
import { useAuth } from '@/features/auth/useAuth';
import { P } from '@/utils/permissions';
import { JobsTab } from './JobsTab';
import { PipelineBoard } from './PipelineBoard';

export default function RecruitmentPage({ tab }: { tab: 'pipeline' | 'jobs' }) {
  const navigate = useNavigate();
  const { can } = useAuth();
  const recruiter = can(P.manageRecruitment);
  const current = recruiter ? tab : 'jobs';
  return (
    <>
      <PageHeader
        title="Recruitment"
        subtitle={recruiter ? 'Job postings and candidate pipeline' : 'Internal job opportunities'}
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Recruitment' }]}
      />
      {recruiter && (
        <Tabs
          value={current}
          onChange={(_, v) => navigate(v === 'jobs' ? '/recruitment/jobs' : '/recruitment')}
          sx={{ mb: 2 }}
          aria-label="Recruitment sections"
        >
          <Tab value="pipeline" label="Candidate pipeline" />
          <Tab value="jobs" label="Job postings" />
        </Tabs>
      )}
      {current === 'pipeline' ? <PipelineBoard /> : <JobsTab />}
    </>
  );
}
