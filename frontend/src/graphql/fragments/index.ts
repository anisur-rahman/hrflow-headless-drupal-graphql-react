import { graphql } from '../generated';

export const EmployeeSummaryFragment = graphql(`
  fragment EmployeeSummary on Employee {
    id
    employeeNumber
    fullName
    firstName
    lastName
    email
    status
    employmentType
    hireDate
    department {
      id
      name
    }
    position {
      id
      title
    }
    location {
      id
      name
    }
  }
`);

export const LeaveRequestFieldsFragment = graphql(`
  fragment LeaveRequestFields on LeaveRequest {
    id
    leaveType
    status
    startDate
    endDate
    days
    reason
    decisionComment
    createdAt
    decidedAt
    canCancel
    canDecide
    employee {
      id
      fullName
    }
    decidedBy {
      id
      fullName
    }
  }
`);

export const ApprovalFieldsFragment = graphql(`
  fragment ApprovalFields on ApprovalRequest {
    id
    type
    title
    summary
    status
    currentLevel
    totalLevels
    levels
    approverRole
    targetId
    createdAt
    decidedAt
    canDecide
    requester {
      id
      fullName
      position {
        title
      }
    }
    approver {
      id
      fullName
    }
    history {
      action
      level
      actor
      comment
      at
    }
  }
`);

export const JobApplicationFieldsFragment = graphql(`
  fragment JobApplicationFields on JobApplication {
    id
    candidateName
    email
    phone
    source
    stage
    rating
    interviewAt
    notes
    resumeUrl
    hirePending
    appliedAt
    job {
      id
      title
      reference
    }
    interviewer {
      id
      fullName
    }
    history {
      stage
      note
      by
      at
    }
  }
`);

export const OnboardingFieldsFragment = graphql(`
  fragment OnboardingFields on OnboardingApplication {
    id
    trackingNumber
    status
    currentStep
    completedSteps
    progress
    data
    submittedAt
    updatedAt
    employee {
      id
      fullName
      position {
        title
      }
      department {
        name
      }
    }
    approval {
      ...ApprovalFields
    }
  }
`);

export const DocumentFieldsFragment = graphql(`
  fragment DocumentFields on HrDocument {
    id
    title
    description
    category
    accessLevel
    version
    fileName
    fileSize
    mimeType
    downloadUrl
    updatedAt
    employee {
      id
      fullName
    }
  }
`);
