import { graphql } from '../generated';

export const OnboardingApplicationsQuery = graphql(`
  query OnboardingApplications($status: OnboardingStatus, $offset: Int, $limit: Int) {
    onboardingApplications(status: $status, offset: $offset, limit: $limit) {
      total
      offset
      limit
      items {
        id
        trackingNumber
        status
        progress
        currentStep
        submittedAt
        updatedAt
        employee {
          id
          fullName
          department {
            name
          }
        }
        approval {
          id
          status
          currentLevel
          totalLevels
        }
      }
    }
  }
`);

export const OnboardingProgressQuery = graphql(`
  query OnboardingProgress($id: ID) {
    onboardingProgress(id: $id) {
      ...OnboardingFields
    }
  }
`);

export const OnboardingOptionsQuery = graphql(`
  query OnboardingOptions {
    departments {
      id
      name
    }
    positions {
      id
      title
      department {
        id
      }
    }
    locations {
      id
      name
    }
    benefitsPlans {
      id
      name
      type
      provider
      employeeMonthlyCost
    }
  }
`);
