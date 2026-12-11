import { graphql } from '../generated';

export const CreateEmployeeMutation = graphql(`
  mutation CreateEmployee($input: EmployeeInput!) {
    createEmployee(input: $input) {
      id
      fullName
    }
  }
`);

export const UpdateEmployeeMutation = graphql(`
  mutation UpdateEmployee($id: ID!, $input: EmployeeInput!) {
    updateEmployee(id: $id, input: $input) {
      ...EmployeeSummary
      phone
      dateOfBirth
      gender
      salary
      manager {
        id
        fullName
      }
    }
  }
`);

export const DeactivateEmployeeMutation = graphql(`
  mutation DeactivateEmployee($id: ID!, $terminationDate: String!, $reason: String!) {
    deactivateEmployee(id: $id, terminationDate: $terminationDate, reason: $reason) {
      id
      status
      terminationDate
    }
  }
`);

export const SaveDepartmentMutation = graphql(`
  mutation SaveDepartment($id: ID, $input: DepartmentInput!) {
    saveDepartment(id: $id, input: $input) {
      id
      name
      code
      description
    }
  }
`);

export const CreateLeaveRequestMutation = graphql(`
  mutation CreateLeaveRequest($input: LeaveRequestInput!) {
    createLeaveRequest(input: $input) {
      id
      status
      message
    }
  }
`);

export const CancelLeaveRequestMutation = graphql(`
  mutation CancelLeaveRequest($id: ID!) {
    cancelLeaveRequest(id: $id) {
      ...LeaveRequestFields
    }
  }
`);

export const ApproveRequestMutation = graphql(`
  mutation ApproveRequest($id: ID!, $comment: String) {
    approveRequest(id: $id, comment: $comment) {
      ...ApprovalFields
    }
  }
`);

export const RejectRequestMutation = graphql(`
  mutation RejectRequest($id: ID!, $comment: String!) {
    rejectRequest(id: $id, comment: $comment) {
      ...ApprovalFields
    }
  }
`);

export const DelegateApprovalMutation = graphql(`
  mutation DelegateApproval($id: ID!, $employeeId: ID!) {
    delegateApproval(id: $id, employeeId: $employeeId) {
      ...ApprovalFields
    }
  }
`);

export const CreateJobPostingMutation = graphql(`
  mutation CreateJobPosting($input: JobPostingInput!) {
    createJobPosting(input: $input) {
      id
      title
    }
  }
`);

export const UpdateJobPostingMutation = graphql(`
  mutation UpdateJobPosting($id: ID!, $input: JobPostingInput!) {
    updateJobPosting(id: $id, input: $input) {
      id
      title
      status
    }
  }
`);

export const SubmitApplicationMutation = graphql(`
  mutation SubmitApplication($input: ApplicationInput!) {
    submitApplication(input: $input) {
      ...JobApplicationFields
    }
  }
`);

export const MoveApplicationStageMutation = graphql(`
  mutation MoveApplicationStage($id: ID!, $stage: ApplicationStage!, $note: String) {
    moveApplicationStage(id: $id, stage: $stage, note: $note) {
      ...JobApplicationFields
    }
  }
`);

export const ScheduleInterviewMutation = graphql(`
  mutation ScheduleInterview($id: ID!, $interviewAt: String!) {
    scheduleInterview(id: $id, interviewAt: $interviewAt) {
      ...JobApplicationFields
    }
  }
`);

export const StartOnboardingMutation = graphql(`
  mutation StartOnboarding($employeeId: ID) {
    startOnboarding(employeeId: $employeeId) {
      id
      trackingNumber
    }
  }
`);

export const SaveOnboardingDraftMutation = graphql(`
  mutation SaveOnboardingDraft($id: ID!, $step: Int!, $data: String!, $validate: Boolean) {
    saveOnboardingDraft(id: $id, step: $step, data: $data, validate: $validate) {
      ...OnboardingFields
    }
  }
`);

export const SubmitOnboardingMutation = graphql(`
  mutation SubmitOnboarding($id: ID!) {
    submitOnboarding(id: $id) {
      ...OnboardingFields
    }
  }
`);

export const EnrollBenefitsMutation = graphql(`
  mutation EnrollBenefits($input: EnrollmentInput!) {
    enrollBenefits(input: $input) {
      id
      status
      coverageLevel
      monthlyCost
    }
  }
`);

export const CreateDocumentMutation = graphql(`
  mutation CreateDocument($input: DocumentInput!) {
    createDocument(input: $input) {
      ...DocumentFields
    }
  }
`);

export const UpdateDocumentMutation = graphql(`
  mutation UpdateDocument($id: ID!, $input: DocumentUpdateInput!) {
    updateDocument(id: $id, input: $input) {
      ...DocumentFields
    }
  }
`);

export const MarkNotificationReadMutation = graphql(`
  mutation MarkNotificationRead($id: ID!) {
    markNotificationRead(id: $id) {
      id
      read
    }
  }
`);

export const MarkAllNotificationsReadMutation = graphql(`
  mutation MarkAllNotificationsRead {
    markAllNotificationsRead
  }
`);

export const UpdateNotificationPreferencesMutation = graphql(`
  mutation UpdateNotificationPreferences($emailNotifications: Boolean!) {
    updateNotificationPreferences(emailNotifications: $emailNotifications) {
      id
      emailNotifications
    }
  }
`);

export const AssignRolesMutation = graphql(`
  mutation AssignRoles($userId: ID!, $roles: [String!]!) {
    assignRoles(userId: $userId, roles: $roles) {
      id
      roles
    }
  }
`);

export const UpdateSystemSettingsMutation = graphql(`
  mutation UpdateSystemSettings($input: SystemSettingsInput!) {
    updateSystemSettings(input: $input) {
      annualLeaveDays
      sickLeaveDays
      personalLeaveDays
      carryOverMaxDays
      escalationDays
      openEnrollmentStart
      openEnrollmentEnd
      newHireEnrollmentDays
      holidays {
        date
        name
      }
    }
  }
`);

export const ApproveLeaveRequestMutation = graphql(`
  mutation ApproveLeaveRequest($id: ID!, $comment: String) {
    approveLeaveRequest(id: $id, comment: $comment) {
      ...LeaveRequestFields
    }
  }
`);

export const RejectLeaveRequestMutation = graphql(`
  mutation RejectLeaveRequest($id: ID!, $comment: String!) {
    rejectLeaveRequest(id: $id, comment: $comment) {
      ...LeaveRequestFields
    }
  }
`);
