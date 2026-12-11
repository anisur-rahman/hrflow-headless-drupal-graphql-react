import { graphql } from '../generated';

export const JobPostingsQuery = graphql(`
  query JobPostings($status: JobStatus, $search: String, $offset: Int, $limit: Int) {
    jobPostings(status: $status, search: $search, offset: $offset, limit: $limit) {
      total
      offset
      limit
      items {
        id
        reference
        title
        description
        status
        employmentType
        openings
        closingDate
        salaryMin
        salaryMax
        applicationCount
        createdAt
        department {
          id
          name
        }
        position {
          id
        }
        location {
          id
          name
        }
        hiringManager {
          id
          fullName
        }
      }
    }
  }
`);

export const JobApplicationsQuery = graphql(`
  query JobApplications($jobId: ID, $stage: ApplicationStage, $search: String, $limit: Int) {
    jobApplications(jobId: $jobId, stage: $stage, search: $search, limit: $limit) {
      total
      items {
        ...JobApplicationFields
      }
    }
  }
`);
