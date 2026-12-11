import { graphql } from '../generated';

export const DashboardQuery = graphql(`
  query Dashboard {
    dashboardStatistics {
      scope
      totalEmployees
      activeEmployees
      newHires
      onLeaveToday
      pendingApprovals
      openJobs
      activeCandidates
      onboardingInProgress
      departmentHeadcount {
        label
        value
      }
      hiresByMonth {
        label
        value
      }
      recentActivity {
        id
        action
        actor
        message
        createdAt
      }
    }
  }
`);

export const WorkforceReportsQuery = graphql(`
  query WorkforceReports {
    workforceReports {
      scope
      headcount
      turnoverRate
      headcountByDepartment {
        label
        value
      }
      headcountByLocation {
        label
        value
      }
      employmentTypes {
        label
        value
      }
      genderDistribution {
        label
        value
      }
      ageBands {
        label
        value
      }
      hiresByMonth {
        label
        value
      }
      terminationsByMonth {
        label
        value
      }
      leaveUtilization {
        label
        value
      }
      recruitmentFunnel {
        label
        value
      }
      onboardingStatus {
        label
        value
      }
    }
  }
`);
