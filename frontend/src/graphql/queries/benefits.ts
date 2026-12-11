import { graphql } from '../generated';

export const BenefitsOverviewQuery = graphql(`
  query BenefitsOverview {
    benefitsPlans {
      id
      name
      type
      provider
      description
      employeeMonthlyCost
      employerMonthlyCost
      eligibleEmploymentTypes
      minTenureDays
      ineligibilityReason
    }
    benefitEnrollments(includeHistory: true) {
      id
      coverageLevel
      status
      effectiveDate
      endDate
      monthlyCost
      plan {
        id
        name
        type
      }
      dependents {
        name
        relationship
        dateOfBirth
      }
    }
    enrollmentWindow {
      open
      reason
      start
      end
    }
  }
`);
