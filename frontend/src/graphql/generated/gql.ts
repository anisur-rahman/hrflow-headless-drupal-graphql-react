/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
  '\n  fragment EmployeeSummary on Employee {\n    id\n    employeeNumber\n    fullName\n    firstName\n    lastName\n    email\n    status\n    employmentType\n    hireDate\n    department {\n      id\n      name\n    }\n    position {\n      id\n      title\n    }\n    location {\n      id\n      name\n    }\n  }\n': typeof types.EmployeeSummaryFragmentDoc;
  '\n  fragment LeaveRequestFields on LeaveRequest {\n    id\n    leaveType\n    status\n    startDate\n    endDate\n    days\n    reason\n    decisionComment\n    createdAt\n    decidedAt\n    canCancel\n    canDecide\n    employee {\n      id\n      fullName\n    }\n    decidedBy {\n      id\n      fullName\n    }\n  }\n': typeof types.LeaveRequestFieldsFragmentDoc;
  '\n  fragment ApprovalFields on ApprovalRequest {\n    id\n    type\n    title\n    summary\n    status\n    currentLevel\n    totalLevels\n    levels\n    approverRole\n    targetId\n    createdAt\n    decidedAt\n    canDecide\n    requester {\n      id\n      fullName\n      position {\n        title\n      }\n    }\n    approver {\n      id\n      fullName\n    }\n    history {\n      action\n      level\n      actor\n      comment\n      at\n    }\n  }\n': typeof types.ApprovalFieldsFragmentDoc;
  '\n  fragment JobApplicationFields on JobApplication {\n    id\n    candidateName\n    email\n    phone\n    source\n    stage\n    rating\n    interviewAt\n    notes\n    resumeUrl\n    hirePending\n    appliedAt\n    job {\n      id\n      title\n      reference\n    }\n    interviewer {\n      id\n      fullName\n    }\n    history {\n      stage\n      note\n      by\n      at\n    }\n  }\n': typeof types.JobApplicationFieldsFragmentDoc;
  '\n  fragment OnboardingFields on OnboardingApplication {\n    id\n    trackingNumber\n    status\n    currentStep\n    completedSteps\n    progress\n    data\n    submittedAt\n    updatedAt\n    employee {\n      id\n      fullName\n      position {\n        title\n      }\n      department {\n        name\n      }\n    }\n    approval {\n      ...ApprovalFields\n    }\n  }\n': typeof types.OnboardingFieldsFragmentDoc;
  '\n  fragment DocumentFields on HrDocument {\n    id\n    title\n    description\n    category\n    accessLevel\n    version\n    fileName\n    fileSize\n    mimeType\n    downloadUrl\n    updatedAt\n    employee {\n      id\n      fullName\n    }\n  }\n': typeof types.DocumentFieldsFragmentDoc;
  '\n  mutation CreateEmployee($input: EmployeeInput!) {\n    createEmployee(input: $input) {\n      id\n      fullName\n    }\n  }\n': typeof types.CreateEmployeeDocument;
  '\n  mutation UpdateEmployee($id: ID!, $input: EmployeeInput!) {\n    updateEmployee(id: $id, input: $input) {\n      ...EmployeeSummary\n      phone\n      dateOfBirth\n      gender\n      salary\n      manager {\n        id\n        fullName\n      }\n    }\n  }\n': typeof types.UpdateEmployeeDocument;
  '\n  mutation DeactivateEmployee($id: ID!, $terminationDate: String!, $reason: String!) {\n    deactivateEmployee(id: $id, terminationDate: $terminationDate, reason: $reason) {\n      id\n      status\n      terminationDate\n    }\n  }\n': typeof types.DeactivateEmployeeDocument;
  '\n  mutation SaveDepartment($id: ID, $input: DepartmentInput!) {\n    saveDepartment(id: $id, input: $input) {\n      id\n      name\n      code\n      description\n    }\n  }\n': typeof types.SaveDepartmentDocument;
  '\n  mutation CreateLeaveRequest($input: LeaveRequestInput!) {\n    createLeaveRequest(input: $input) {\n      id\n      status\n      message\n    }\n  }\n': typeof types.CreateLeaveRequestDocument;
  '\n  mutation CancelLeaveRequest($id: ID!) {\n    cancelLeaveRequest(id: $id) {\n      ...LeaveRequestFields\n    }\n  }\n': typeof types.CancelLeaveRequestDocument;
  '\n  mutation ApproveRequest($id: ID!, $comment: String) {\n    approveRequest(id: $id, comment: $comment) {\n      ...ApprovalFields\n    }\n  }\n': typeof types.ApproveRequestDocument;
  '\n  mutation RejectRequest($id: ID!, $comment: String!) {\n    rejectRequest(id: $id, comment: $comment) {\n      ...ApprovalFields\n    }\n  }\n': typeof types.RejectRequestDocument;
  '\n  mutation DelegateApproval($id: ID!, $employeeId: ID!) {\n    delegateApproval(id: $id, employeeId: $employeeId) {\n      ...ApprovalFields\n    }\n  }\n': typeof types.DelegateApprovalDocument;
  '\n  mutation CreateJobPosting($input: JobPostingInput!) {\n    createJobPosting(input: $input) {\n      id\n      title\n    }\n  }\n': typeof types.CreateJobPostingDocument;
  '\n  mutation UpdateJobPosting($id: ID!, $input: JobPostingInput!) {\n    updateJobPosting(id: $id, input: $input) {\n      id\n      title\n      status\n    }\n  }\n': typeof types.UpdateJobPostingDocument;
  '\n  mutation SubmitApplication($input: ApplicationInput!) {\n    submitApplication(input: $input) {\n      ...JobApplicationFields\n    }\n  }\n': typeof types.SubmitApplicationDocument;
  '\n  mutation MoveApplicationStage($id: ID!, $stage: ApplicationStage!, $note: String) {\n    moveApplicationStage(id: $id, stage: $stage, note: $note) {\n      ...JobApplicationFields\n    }\n  }\n': typeof types.MoveApplicationStageDocument;
  '\n  mutation ScheduleInterview($id: ID!, $interviewAt: String!) {\n    scheduleInterview(id: $id, interviewAt: $interviewAt) {\n      ...JobApplicationFields\n    }\n  }\n': typeof types.ScheduleInterviewDocument;
  '\n  mutation StartOnboarding($employeeId: ID) {\n    startOnboarding(employeeId: $employeeId) {\n      id\n      trackingNumber\n    }\n  }\n': typeof types.StartOnboardingDocument;
  '\n  mutation SaveOnboardingDraft($id: ID!, $step: Int!, $data: String!, $validate: Boolean) {\n    saveOnboardingDraft(id: $id, step: $step, data: $data, validate: $validate) {\n      ...OnboardingFields\n    }\n  }\n': typeof types.SaveOnboardingDraftDocument;
  '\n  mutation SubmitOnboarding($id: ID!) {\n    submitOnboarding(id: $id) {\n      ...OnboardingFields\n    }\n  }\n': typeof types.SubmitOnboardingDocument;
  '\n  mutation EnrollBenefits($input: EnrollmentInput!) {\n    enrollBenefits(input: $input) {\n      id\n      status\n      coverageLevel\n      monthlyCost\n    }\n  }\n': typeof types.EnrollBenefitsDocument;
  '\n  mutation CreateDocument($input: DocumentInput!) {\n    createDocument(input: $input) {\n      ...DocumentFields\n    }\n  }\n': typeof types.CreateDocumentDocument;
  '\n  mutation UpdateDocument($id: ID!, $input: DocumentUpdateInput!) {\n    updateDocument(id: $id, input: $input) {\n      ...DocumentFields\n    }\n  }\n': typeof types.UpdateDocumentDocument;
  '\n  mutation MarkNotificationRead($id: ID!) {\n    markNotificationRead(id: $id) {\n      id\n      read\n    }\n  }\n': typeof types.MarkNotificationReadDocument;
  '\n  mutation MarkAllNotificationsRead {\n    markAllNotificationsRead\n  }\n': typeof types.MarkAllNotificationsReadDocument;
  '\n  mutation UpdateNotificationPreferences($emailNotifications: Boolean!) {\n    updateNotificationPreferences(emailNotifications: $emailNotifications) {\n      id\n      emailNotifications\n    }\n  }\n': typeof types.UpdateNotificationPreferencesDocument;
  '\n  mutation AssignRoles($userId: ID!, $roles: [String!]!) {\n    assignRoles(userId: $userId, roles: $roles) {\n      id\n      roles\n    }\n  }\n': typeof types.AssignRolesDocument;
  '\n  mutation UpdateSystemSettings($input: SystemSettingsInput!) {\n    updateSystemSettings(input: $input) {\n      annualLeaveDays\n      sickLeaveDays\n      personalLeaveDays\n      carryOverMaxDays\n      escalationDays\n      openEnrollmentStart\n      openEnrollmentEnd\n      newHireEnrollmentDays\n      holidays {\n        date\n        name\n      }\n    }\n  }\n': typeof types.UpdateSystemSettingsDocument;
  '\n  mutation ApproveLeaveRequest($id: ID!, $comment: String) {\n    approveLeaveRequest(id: $id, comment: $comment) {\n      ...LeaveRequestFields\n    }\n  }\n': typeof types.ApproveLeaveRequestDocument;
  '\n  mutation RejectLeaveRequest($id: ID!, $comment: String!) {\n    rejectLeaveRequest(id: $id, comment: $comment) {\n      ...LeaveRequestFields\n    }\n  }\n': typeof types.RejectLeaveRequestDocument;
  '\n  query AuditLogs($action: String, $offset: Int, $limit: Int) {\n    auditLogs(action: $action, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        action\n        actor\n        targetType\n        targetId\n        message\n        ip\n        createdAt\n      }\n    }\n  }\n': typeof types.AuditLogsDocument;
  '\n  query SystemUsers($search: String, $offset: Int, $limit: Int) {\n    systemUsers(search: $search, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        name\n        email\n        roles\n        active\n        lastAccess\n        employee {\n          id\n          fullName\n        }\n      }\n    }\n    roles {\n      id\n      label\n    }\n  }\n': typeof types.SystemUsersDocument;
  '\n  query SystemSettings {\n    systemSettings {\n      annualLeaveDays\n      sickLeaveDays\n      personalLeaveDays\n      carryOverMaxDays\n      escalationDays\n      openEnrollmentStart\n      openEnrollmentEnd\n      newHireEnrollmentDays\n      holidays {\n        date\n        name\n      }\n    }\n  }\n': typeof types.SystemSettingsDocument;
  '\n  query ApprovalInbox($box: ApprovalBox, $status: ApprovalStatus, $offset: Int, $limit: Int) {\n    approvalInbox(box: $box, status: $status, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...ApprovalFields\n      }\n    }\n  }\n': typeof types.ApprovalInboxDocument;
  '\n  query BenefitsOverview {\n    benefitsPlans {\n      id\n      name\n      type\n      provider\n      description\n      employeeMonthlyCost\n      employerMonthlyCost\n      eligibleEmploymentTypes\n      minTenureDays\n      ineligibilityReason\n    }\n    benefitEnrollments(includeHistory: true) {\n      id\n      coverageLevel\n      status\n      effectiveDate\n      endDate\n      monthlyCost\n      plan {\n        id\n        name\n        type\n      }\n      dependents {\n        name\n        relationship\n        dateOfBirth\n      }\n    }\n    enrollmentWindow {\n      open\n      reason\n      start\n      end\n    }\n  }\n': typeof types.BenefitsOverviewDocument;
  '\n  query Documents($filter: DocumentFilter, $offset: Int, $limit: Int) {\n    documents(filter: $filter, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...DocumentFields\n      }\n    }\n  }\n': typeof types.DocumentsDocument;
  '\n  query DocumentVersions($id: ID!) {\n    document(id: $id) {\n      id\n      title\n      versions {\n        revisionId\n        version\n        fileName\n        createdAt\n        author\n        log\n        downloadUrl\n      }\n    }\n  }\n': typeof types.DocumentVersionsDocument;
  '\n  query Employees(\n    $filter: EmployeeFilter\n    $sort: EmployeeSortField\n    $direction: SortDirection\n    $offset: Int\n    $limit: Int\n  ) {\n    employees(filter: $filter, sort: $sort, direction: $direction, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...EmployeeSummary\n        manager {\n          id\n          fullName\n        }\n      }\n    }\n  }\n': typeof types.EmployeesDocument;
  '\n  query Employee($id: ID!) {\n    employee(id: $id) {\n      ...EmployeeSummary\n      phone\n      dateOfBirth\n      gender\n      salary\n      terminationDate\n      hasAccount\n      canEdit\n      canViewSensitive\n      manager {\n        id\n        fullName\n        position {\n          title\n        }\n      }\n      directReports {\n        id\n        fullName\n        position {\n          title\n        }\n      }\n      history {\n        id\n        changeType\n        effectiveDate\n        description\n      }\n    }\n  }\n': typeof types.EmployeeDocument;
  '\n  query OrganizationOptions {\n    departments {\n      id\n      name\n      code\n    }\n    positions {\n      id\n      title\n      department {\n        id\n      }\n    }\n    locations {\n      id\n      name\n    }\n  }\n': typeof types.OrganizationOptionsDocument;
  '\n  query Departments {\n    departments {\n      id\n      name\n      code\n      description\n      headcount\n      parent {\n        id\n        name\n      }\n      head {\n        id\n        fullName\n      }\n    }\n  }\n': typeof types.DepartmentsDocument;
  '\n  query Positions($departmentId: ID) {\n    positions(departmentId: $departmentId) {\n      id\n      title\n      code\n      grade\n      salaryMin\n      salaryMax\n      department {\n        id\n        name\n      }\n    }\n  }\n': typeof types.PositionsDocument;
  '\n  query Locations {\n    locations {\n      id\n      name\n      address\n      city\n      state\n      country\n      timezone\n      headcount\n    }\n  }\n': typeof types.LocationsDocument;
  '\n  query OrganizationChart {\n    organizationChart {\n      id\n      name\n      title\n      department\n      managerId\n      directReportCount\n    }\n  }\n': typeof types.OrganizationChartDocument;
  '\n  query LeaveOverview($filter: LeaveFilter, $offset: Int, $limit: Int, $year: Int) {\n    leaveRequests(filter: $filter, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...LeaveRequestFields\n      }\n    }\n    leaveBalance(year: $year) {\n      id\n      leaveType\n      year\n      entitled\n      used\n      pending\n      available\n    }\n  }\n': typeof types.LeaveOverviewDocument;
  '\n  query TeamCalendar($from: String!, $to: String!, $year: Int) {\n    teamCalendar(from: $from, to: $to) {\n      id\n      leaveType\n      status\n      startDate\n      endDate\n      days\n      employee {\n        id\n        fullName\n      }\n    }\n    holidays(year: $year) {\n      date\n      name\n    }\n  }\n': typeof types.TeamCalendarDocument;
  '\n  query Holidays($year: Int) {\n    holidays(year: $year) {\n      date\n      name\n    }\n  }\n': typeof types.HolidaysDocument;
  '\n  query OnboardingApplications($status: OnboardingStatus, $offset: Int, $limit: Int) {\n    onboardingApplications(status: $status, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        trackingNumber\n        status\n        progress\n        currentStep\n        submittedAt\n        updatedAt\n        employee {\n          id\n          fullName\n          department {\n            name\n          }\n        }\n        approval {\n          id\n          status\n          currentLevel\n          totalLevels\n        }\n      }\n    }\n  }\n': typeof types.OnboardingApplicationsDocument;
  '\n  query OnboardingProgress($id: ID) {\n    onboardingProgress(id: $id) {\n      ...OnboardingFields\n    }\n  }\n': typeof types.OnboardingProgressDocument;
  '\n  query OnboardingOptions {\n    departments {\n      id\n      name\n    }\n    positions {\n      id\n      title\n      department {\n        id\n      }\n    }\n    locations {\n      id\n      name\n    }\n    benefitsPlans {\n      id\n      name\n      type\n      provider\n      employeeMonthlyCost\n    }\n  }\n': typeof types.OnboardingOptionsDocument;
  '\n  query JobPostings($status: JobStatus, $search: String, $offset: Int, $limit: Int) {\n    jobPostings(status: $status, search: $search, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        reference\n        title\n        description\n        status\n        employmentType\n        openings\n        closingDate\n        salaryMin\n        salaryMax\n        applicationCount\n        createdAt\n        department {\n          id\n          name\n        }\n        position {\n          id\n        }\n        location {\n          id\n          name\n        }\n        hiringManager {\n          id\n          fullName\n        }\n      }\n    }\n  }\n': typeof types.JobPostingsDocument;
  '\n  query JobApplications($jobId: ID, $stage: ApplicationStage, $search: String, $limit: Int) {\n    jobApplications(jobId: $jobId, stage: $stage, search: $search, limit: $limit) {\n      total\n      items {\n        ...JobApplicationFields\n      }\n    }\n  }\n': typeof types.JobApplicationsDocument;
  '\n  query Dashboard {\n    dashboardStatistics {\n      scope\n      totalEmployees\n      activeEmployees\n      newHires\n      onLeaveToday\n      pendingApprovals\n      openJobs\n      activeCandidates\n      onboardingInProgress\n      departmentHeadcount {\n        label\n        value\n      }\n      hiresByMonth {\n        label\n        value\n      }\n      recentActivity {\n        id\n        action\n        actor\n        message\n        createdAt\n      }\n    }\n  }\n': typeof types.DashboardDocument;
  '\n  query WorkforceReports {\n    workforceReports {\n      scope\n      headcount\n      turnoverRate\n      headcountByDepartment {\n        label\n        value\n      }\n      headcountByLocation {\n        label\n        value\n      }\n      employmentTypes {\n        label\n        value\n      }\n      genderDistribution {\n        label\n        value\n      }\n      ageBands {\n        label\n        value\n      }\n      hiresByMonth {\n        label\n        value\n      }\n      terminationsByMonth {\n        label\n        value\n      }\n      leaveUtilization {\n        label\n        value\n      }\n      recruitmentFunnel {\n        label\n        value\n      }\n      onboardingStatus {\n        label\n        value\n      }\n    }\n  }\n': typeof types.WorkforceReportsDocument;
  '\n  query Viewer {\n    viewer {\n      id\n      name\n      email\n      roles\n      permissions\n      emailNotifications\n      unreadNotifications\n      employee {\n        id\n        fullName\n        firstName\n        employeeNumber\n        position {\n          title\n        }\n        department {\n          name\n        }\n      }\n    }\n  }\n': typeof types.ViewerDocument;
  '\n  query GlobalSearch($term: String!) {\n    search(term: $term, limit: 6) {\n      type\n      id\n      title\n      subtitle\n      url\n    }\n  }\n': typeof types.GlobalSearchDocument;
  '\n  query Notifications($unreadOnly: Boolean, $offset: Int, $limit: Int) {\n    notifications(unreadOnly: $unreadOnly, offset: $offset, limit: $limit) {\n      total\n      unread\n      items {\n        id\n        message\n        link\n        type\n        read\n        createdAt\n      }\n    }\n  }\n': typeof types.NotificationsDocument;
};
const documents: Documents = {
  '\n  fragment EmployeeSummary on Employee {\n    id\n    employeeNumber\n    fullName\n    firstName\n    lastName\n    email\n    status\n    employmentType\n    hireDate\n    department {\n      id\n      name\n    }\n    position {\n      id\n      title\n    }\n    location {\n      id\n      name\n    }\n  }\n':
    types.EmployeeSummaryFragmentDoc,
  '\n  fragment LeaveRequestFields on LeaveRequest {\n    id\n    leaveType\n    status\n    startDate\n    endDate\n    days\n    reason\n    decisionComment\n    createdAt\n    decidedAt\n    canCancel\n    canDecide\n    employee {\n      id\n      fullName\n    }\n    decidedBy {\n      id\n      fullName\n    }\n  }\n':
    types.LeaveRequestFieldsFragmentDoc,
  '\n  fragment ApprovalFields on ApprovalRequest {\n    id\n    type\n    title\n    summary\n    status\n    currentLevel\n    totalLevels\n    levels\n    approverRole\n    targetId\n    createdAt\n    decidedAt\n    canDecide\n    requester {\n      id\n      fullName\n      position {\n        title\n      }\n    }\n    approver {\n      id\n      fullName\n    }\n    history {\n      action\n      level\n      actor\n      comment\n      at\n    }\n  }\n':
    types.ApprovalFieldsFragmentDoc,
  '\n  fragment JobApplicationFields on JobApplication {\n    id\n    candidateName\n    email\n    phone\n    source\n    stage\n    rating\n    interviewAt\n    notes\n    resumeUrl\n    hirePending\n    appliedAt\n    job {\n      id\n      title\n      reference\n    }\n    interviewer {\n      id\n      fullName\n    }\n    history {\n      stage\n      note\n      by\n      at\n    }\n  }\n':
    types.JobApplicationFieldsFragmentDoc,
  '\n  fragment OnboardingFields on OnboardingApplication {\n    id\n    trackingNumber\n    status\n    currentStep\n    completedSteps\n    progress\n    data\n    submittedAt\n    updatedAt\n    employee {\n      id\n      fullName\n      position {\n        title\n      }\n      department {\n        name\n      }\n    }\n    approval {\n      ...ApprovalFields\n    }\n  }\n':
    types.OnboardingFieldsFragmentDoc,
  '\n  fragment DocumentFields on HrDocument {\n    id\n    title\n    description\n    category\n    accessLevel\n    version\n    fileName\n    fileSize\n    mimeType\n    downloadUrl\n    updatedAt\n    employee {\n      id\n      fullName\n    }\n  }\n':
    types.DocumentFieldsFragmentDoc,
  '\n  mutation CreateEmployee($input: EmployeeInput!) {\n    createEmployee(input: $input) {\n      id\n      fullName\n    }\n  }\n':
    types.CreateEmployeeDocument,
  '\n  mutation UpdateEmployee($id: ID!, $input: EmployeeInput!) {\n    updateEmployee(id: $id, input: $input) {\n      ...EmployeeSummary\n      phone\n      dateOfBirth\n      gender\n      salary\n      manager {\n        id\n        fullName\n      }\n    }\n  }\n':
    types.UpdateEmployeeDocument,
  '\n  mutation DeactivateEmployee($id: ID!, $terminationDate: String!, $reason: String!) {\n    deactivateEmployee(id: $id, terminationDate: $terminationDate, reason: $reason) {\n      id\n      status\n      terminationDate\n    }\n  }\n':
    types.DeactivateEmployeeDocument,
  '\n  mutation SaveDepartment($id: ID, $input: DepartmentInput!) {\n    saveDepartment(id: $id, input: $input) {\n      id\n      name\n      code\n      description\n    }\n  }\n':
    types.SaveDepartmentDocument,
  '\n  mutation CreateLeaveRequest($input: LeaveRequestInput!) {\n    createLeaveRequest(input: $input) {\n      id\n      status\n      message\n    }\n  }\n':
    types.CreateLeaveRequestDocument,
  '\n  mutation CancelLeaveRequest($id: ID!) {\n    cancelLeaveRequest(id: $id) {\n      ...LeaveRequestFields\n    }\n  }\n':
    types.CancelLeaveRequestDocument,
  '\n  mutation ApproveRequest($id: ID!, $comment: String) {\n    approveRequest(id: $id, comment: $comment) {\n      ...ApprovalFields\n    }\n  }\n':
    types.ApproveRequestDocument,
  '\n  mutation RejectRequest($id: ID!, $comment: String!) {\n    rejectRequest(id: $id, comment: $comment) {\n      ...ApprovalFields\n    }\n  }\n':
    types.RejectRequestDocument,
  '\n  mutation DelegateApproval($id: ID!, $employeeId: ID!) {\n    delegateApproval(id: $id, employeeId: $employeeId) {\n      ...ApprovalFields\n    }\n  }\n':
    types.DelegateApprovalDocument,
  '\n  mutation CreateJobPosting($input: JobPostingInput!) {\n    createJobPosting(input: $input) {\n      id\n      title\n    }\n  }\n':
    types.CreateJobPostingDocument,
  '\n  mutation UpdateJobPosting($id: ID!, $input: JobPostingInput!) {\n    updateJobPosting(id: $id, input: $input) {\n      id\n      title\n      status\n    }\n  }\n':
    types.UpdateJobPostingDocument,
  '\n  mutation SubmitApplication($input: ApplicationInput!) {\n    submitApplication(input: $input) {\n      ...JobApplicationFields\n    }\n  }\n':
    types.SubmitApplicationDocument,
  '\n  mutation MoveApplicationStage($id: ID!, $stage: ApplicationStage!, $note: String) {\n    moveApplicationStage(id: $id, stage: $stage, note: $note) {\n      ...JobApplicationFields\n    }\n  }\n':
    types.MoveApplicationStageDocument,
  '\n  mutation ScheduleInterview($id: ID!, $interviewAt: String!) {\n    scheduleInterview(id: $id, interviewAt: $interviewAt) {\n      ...JobApplicationFields\n    }\n  }\n':
    types.ScheduleInterviewDocument,
  '\n  mutation StartOnboarding($employeeId: ID) {\n    startOnboarding(employeeId: $employeeId) {\n      id\n      trackingNumber\n    }\n  }\n':
    types.StartOnboardingDocument,
  '\n  mutation SaveOnboardingDraft($id: ID!, $step: Int!, $data: String!, $validate: Boolean) {\n    saveOnboardingDraft(id: $id, step: $step, data: $data, validate: $validate) {\n      ...OnboardingFields\n    }\n  }\n':
    types.SaveOnboardingDraftDocument,
  '\n  mutation SubmitOnboarding($id: ID!) {\n    submitOnboarding(id: $id) {\n      ...OnboardingFields\n    }\n  }\n':
    types.SubmitOnboardingDocument,
  '\n  mutation EnrollBenefits($input: EnrollmentInput!) {\n    enrollBenefits(input: $input) {\n      id\n      status\n      coverageLevel\n      monthlyCost\n    }\n  }\n':
    types.EnrollBenefitsDocument,
  '\n  mutation CreateDocument($input: DocumentInput!) {\n    createDocument(input: $input) {\n      ...DocumentFields\n    }\n  }\n':
    types.CreateDocumentDocument,
  '\n  mutation UpdateDocument($id: ID!, $input: DocumentUpdateInput!) {\n    updateDocument(id: $id, input: $input) {\n      ...DocumentFields\n    }\n  }\n':
    types.UpdateDocumentDocument,
  '\n  mutation MarkNotificationRead($id: ID!) {\n    markNotificationRead(id: $id) {\n      id\n      read\n    }\n  }\n':
    types.MarkNotificationReadDocument,
  '\n  mutation MarkAllNotificationsRead {\n    markAllNotificationsRead\n  }\n':
    types.MarkAllNotificationsReadDocument,
  '\n  mutation UpdateNotificationPreferences($emailNotifications: Boolean!) {\n    updateNotificationPreferences(emailNotifications: $emailNotifications) {\n      id\n      emailNotifications\n    }\n  }\n':
    types.UpdateNotificationPreferencesDocument,
  '\n  mutation AssignRoles($userId: ID!, $roles: [String!]!) {\n    assignRoles(userId: $userId, roles: $roles) {\n      id\n      roles\n    }\n  }\n':
    types.AssignRolesDocument,
  '\n  mutation UpdateSystemSettings($input: SystemSettingsInput!) {\n    updateSystemSettings(input: $input) {\n      annualLeaveDays\n      sickLeaveDays\n      personalLeaveDays\n      carryOverMaxDays\n      escalationDays\n      openEnrollmentStart\n      openEnrollmentEnd\n      newHireEnrollmentDays\n      holidays {\n        date\n        name\n      }\n    }\n  }\n':
    types.UpdateSystemSettingsDocument,
  '\n  mutation ApproveLeaveRequest($id: ID!, $comment: String) {\n    approveLeaveRequest(id: $id, comment: $comment) {\n      ...LeaveRequestFields\n    }\n  }\n':
    types.ApproveLeaveRequestDocument,
  '\n  mutation RejectLeaveRequest($id: ID!, $comment: String!) {\n    rejectLeaveRequest(id: $id, comment: $comment) {\n      ...LeaveRequestFields\n    }\n  }\n':
    types.RejectLeaveRequestDocument,
  '\n  query AuditLogs($action: String, $offset: Int, $limit: Int) {\n    auditLogs(action: $action, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        action\n        actor\n        targetType\n        targetId\n        message\n        ip\n        createdAt\n      }\n    }\n  }\n':
    types.AuditLogsDocument,
  '\n  query SystemUsers($search: String, $offset: Int, $limit: Int) {\n    systemUsers(search: $search, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        name\n        email\n        roles\n        active\n        lastAccess\n        employee {\n          id\n          fullName\n        }\n      }\n    }\n    roles {\n      id\n      label\n    }\n  }\n':
    types.SystemUsersDocument,
  '\n  query SystemSettings {\n    systemSettings {\n      annualLeaveDays\n      sickLeaveDays\n      personalLeaveDays\n      carryOverMaxDays\n      escalationDays\n      openEnrollmentStart\n      openEnrollmentEnd\n      newHireEnrollmentDays\n      holidays {\n        date\n        name\n      }\n    }\n  }\n':
    types.SystemSettingsDocument,
  '\n  query ApprovalInbox($box: ApprovalBox, $status: ApprovalStatus, $offset: Int, $limit: Int) {\n    approvalInbox(box: $box, status: $status, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...ApprovalFields\n      }\n    }\n  }\n':
    types.ApprovalInboxDocument,
  '\n  query BenefitsOverview {\n    benefitsPlans {\n      id\n      name\n      type\n      provider\n      description\n      employeeMonthlyCost\n      employerMonthlyCost\n      eligibleEmploymentTypes\n      minTenureDays\n      ineligibilityReason\n    }\n    benefitEnrollments(includeHistory: true) {\n      id\n      coverageLevel\n      status\n      effectiveDate\n      endDate\n      monthlyCost\n      plan {\n        id\n        name\n        type\n      }\n      dependents {\n        name\n        relationship\n        dateOfBirth\n      }\n    }\n    enrollmentWindow {\n      open\n      reason\n      start\n      end\n    }\n  }\n':
    types.BenefitsOverviewDocument,
  '\n  query Documents($filter: DocumentFilter, $offset: Int, $limit: Int) {\n    documents(filter: $filter, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...DocumentFields\n      }\n    }\n  }\n':
    types.DocumentsDocument,
  '\n  query DocumentVersions($id: ID!) {\n    document(id: $id) {\n      id\n      title\n      versions {\n        revisionId\n        version\n        fileName\n        createdAt\n        author\n        log\n        downloadUrl\n      }\n    }\n  }\n':
    types.DocumentVersionsDocument,
  '\n  query Employees(\n    $filter: EmployeeFilter\n    $sort: EmployeeSortField\n    $direction: SortDirection\n    $offset: Int\n    $limit: Int\n  ) {\n    employees(filter: $filter, sort: $sort, direction: $direction, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...EmployeeSummary\n        manager {\n          id\n          fullName\n        }\n      }\n    }\n  }\n':
    types.EmployeesDocument,
  '\n  query Employee($id: ID!) {\n    employee(id: $id) {\n      ...EmployeeSummary\n      phone\n      dateOfBirth\n      gender\n      salary\n      terminationDate\n      hasAccount\n      canEdit\n      canViewSensitive\n      manager {\n        id\n        fullName\n        position {\n          title\n        }\n      }\n      directReports {\n        id\n        fullName\n        position {\n          title\n        }\n      }\n      history {\n        id\n        changeType\n        effectiveDate\n        description\n      }\n    }\n  }\n':
    types.EmployeeDocument,
  '\n  query OrganizationOptions {\n    departments {\n      id\n      name\n      code\n    }\n    positions {\n      id\n      title\n      department {\n        id\n      }\n    }\n    locations {\n      id\n      name\n    }\n  }\n':
    types.OrganizationOptionsDocument,
  '\n  query Departments {\n    departments {\n      id\n      name\n      code\n      description\n      headcount\n      parent {\n        id\n        name\n      }\n      head {\n        id\n        fullName\n      }\n    }\n  }\n':
    types.DepartmentsDocument,
  '\n  query Positions($departmentId: ID) {\n    positions(departmentId: $departmentId) {\n      id\n      title\n      code\n      grade\n      salaryMin\n      salaryMax\n      department {\n        id\n        name\n      }\n    }\n  }\n':
    types.PositionsDocument,
  '\n  query Locations {\n    locations {\n      id\n      name\n      address\n      city\n      state\n      country\n      timezone\n      headcount\n    }\n  }\n':
    types.LocationsDocument,
  '\n  query OrganizationChart {\n    organizationChart {\n      id\n      name\n      title\n      department\n      managerId\n      directReportCount\n    }\n  }\n':
    types.OrganizationChartDocument,
  '\n  query LeaveOverview($filter: LeaveFilter, $offset: Int, $limit: Int, $year: Int) {\n    leaveRequests(filter: $filter, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...LeaveRequestFields\n      }\n    }\n    leaveBalance(year: $year) {\n      id\n      leaveType\n      year\n      entitled\n      used\n      pending\n      available\n    }\n  }\n':
    types.LeaveOverviewDocument,
  '\n  query TeamCalendar($from: String!, $to: String!, $year: Int) {\n    teamCalendar(from: $from, to: $to) {\n      id\n      leaveType\n      status\n      startDate\n      endDate\n      days\n      employee {\n        id\n        fullName\n      }\n    }\n    holidays(year: $year) {\n      date\n      name\n    }\n  }\n':
    types.TeamCalendarDocument,
  '\n  query Holidays($year: Int) {\n    holidays(year: $year) {\n      date\n      name\n    }\n  }\n':
    types.HolidaysDocument,
  '\n  query OnboardingApplications($status: OnboardingStatus, $offset: Int, $limit: Int) {\n    onboardingApplications(status: $status, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        trackingNumber\n        status\n        progress\n        currentStep\n        submittedAt\n        updatedAt\n        employee {\n          id\n          fullName\n          department {\n            name\n          }\n        }\n        approval {\n          id\n          status\n          currentLevel\n          totalLevels\n        }\n      }\n    }\n  }\n':
    types.OnboardingApplicationsDocument,
  '\n  query OnboardingProgress($id: ID) {\n    onboardingProgress(id: $id) {\n      ...OnboardingFields\n    }\n  }\n':
    types.OnboardingProgressDocument,
  '\n  query OnboardingOptions {\n    departments {\n      id\n      name\n    }\n    positions {\n      id\n      title\n      department {\n        id\n      }\n    }\n    locations {\n      id\n      name\n    }\n    benefitsPlans {\n      id\n      name\n      type\n      provider\n      employeeMonthlyCost\n    }\n  }\n':
    types.OnboardingOptionsDocument,
  '\n  query JobPostings($status: JobStatus, $search: String, $offset: Int, $limit: Int) {\n    jobPostings(status: $status, search: $search, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        reference\n        title\n        description\n        status\n        employmentType\n        openings\n        closingDate\n        salaryMin\n        salaryMax\n        applicationCount\n        createdAt\n        department {\n          id\n          name\n        }\n        position {\n          id\n        }\n        location {\n          id\n          name\n        }\n        hiringManager {\n          id\n          fullName\n        }\n      }\n    }\n  }\n':
    types.JobPostingsDocument,
  '\n  query JobApplications($jobId: ID, $stage: ApplicationStage, $search: String, $limit: Int) {\n    jobApplications(jobId: $jobId, stage: $stage, search: $search, limit: $limit) {\n      total\n      items {\n        ...JobApplicationFields\n      }\n    }\n  }\n':
    types.JobApplicationsDocument,
  '\n  query Dashboard {\n    dashboardStatistics {\n      scope\n      totalEmployees\n      activeEmployees\n      newHires\n      onLeaveToday\n      pendingApprovals\n      openJobs\n      activeCandidates\n      onboardingInProgress\n      departmentHeadcount {\n        label\n        value\n      }\n      hiresByMonth {\n        label\n        value\n      }\n      recentActivity {\n        id\n        action\n        actor\n        message\n        createdAt\n      }\n    }\n  }\n':
    types.DashboardDocument,
  '\n  query WorkforceReports {\n    workforceReports {\n      scope\n      headcount\n      turnoverRate\n      headcountByDepartment {\n        label\n        value\n      }\n      headcountByLocation {\n        label\n        value\n      }\n      employmentTypes {\n        label\n        value\n      }\n      genderDistribution {\n        label\n        value\n      }\n      ageBands {\n        label\n        value\n      }\n      hiresByMonth {\n        label\n        value\n      }\n      terminationsByMonth {\n        label\n        value\n      }\n      leaveUtilization {\n        label\n        value\n      }\n      recruitmentFunnel {\n        label\n        value\n      }\n      onboardingStatus {\n        label\n        value\n      }\n    }\n  }\n':
    types.WorkforceReportsDocument,
  '\n  query Viewer {\n    viewer {\n      id\n      name\n      email\n      roles\n      permissions\n      emailNotifications\n      unreadNotifications\n      employee {\n        id\n        fullName\n        firstName\n        employeeNumber\n        position {\n          title\n        }\n        department {\n          name\n        }\n      }\n    }\n  }\n':
    types.ViewerDocument,
  '\n  query GlobalSearch($term: String!) {\n    search(term: $term, limit: 6) {\n      type\n      id\n      title\n      subtitle\n      url\n    }\n  }\n':
    types.GlobalSearchDocument,
  '\n  query Notifications($unreadOnly: Boolean, $offset: Int, $limit: Int) {\n    notifications(unreadOnly: $unreadOnly, offset: $offset, limit: $limit) {\n      total\n      unread\n      items {\n        id\n        message\n        link\n        type\n        read\n        createdAt\n      }\n    }\n  }\n':
    types.NotificationsDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  fragment EmployeeSummary on Employee {\n    id\n    employeeNumber\n    fullName\n    firstName\n    lastName\n    email\n    status\n    employmentType\n    hireDate\n    department {\n      id\n      name\n    }\n    position {\n      id\n      title\n    }\n    location {\n      id\n      name\n    }\n  }\n',
): (typeof documents)['\n  fragment EmployeeSummary on Employee {\n    id\n    employeeNumber\n    fullName\n    firstName\n    lastName\n    email\n    status\n    employmentType\n    hireDate\n    department {\n      id\n      name\n    }\n    position {\n      id\n      title\n    }\n    location {\n      id\n      name\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  fragment LeaveRequestFields on LeaveRequest {\n    id\n    leaveType\n    status\n    startDate\n    endDate\n    days\n    reason\n    decisionComment\n    createdAt\n    decidedAt\n    canCancel\n    canDecide\n    employee {\n      id\n      fullName\n    }\n    decidedBy {\n      id\n      fullName\n    }\n  }\n',
): (typeof documents)['\n  fragment LeaveRequestFields on LeaveRequest {\n    id\n    leaveType\n    status\n    startDate\n    endDate\n    days\n    reason\n    decisionComment\n    createdAt\n    decidedAt\n    canCancel\n    canDecide\n    employee {\n      id\n      fullName\n    }\n    decidedBy {\n      id\n      fullName\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  fragment ApprovalFields on ApprovalRequest {\n    id\n    type\n    title\n    summary\n    status\n    currentLevel\n    totalLevels\n    levels\n    approverRole\n    targetId\n    createdAt\n    decidedAt\n    canDecide\n    requester {\n      id\n      fullName\n      position {\n        title\n      }\n    }\n    approver {\n      id\n      fullName\n    }\n    history {\n      action\n      level\n      actor\n      comment\n      at\n    }\n  }\n',
): (typeof documents)['\n  fragment ApprovalFields on ApprovalRequest {\n    id\n    type\n    title\n    summary\n    status\n    currentLevel\n    totalLevels\n    levels\n    approverRole\n    targetId\n    createdAt\n    decidedAt\n    canDecide\n    requester {\n      id\n      fullName\n      position {\n        title\n      }\n    }\n    approver {\n      id\n      fullName\n    }\n    history {\n      action\n      level\n      actor\n      comment\n      at\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  fragment JobApplicationFields on JobApplication {\n    id\n    candidateName\n    email\n    phone\n    source\n    stage\n    rating\n    interviewAt\n    notes\n    resumeUrl\n    hirePending\n    appliedAt\n    job {\n      id\n      title\n      reference\n    }\n    interviewer {\n      id\n      fullName\n    }\n    history {\n      stage\n      note\n      by\n      at\n    }\n  }\n',
): (typeof documents)['\n  fragment JobApplicationFields on JobApplication {\n    id\n    candidateName\n    email\n    phone\n    source\n    stage\n    rating\n    interviewAt\n    notes\n    resumeUrl\n    hirePending\n    appliedAt\n    job {\n      id\n      title\n      reference\n    }\n    interviewer {\n      id\n      fullName\n    }\n    history {\n      stage\n      note\n      by\n      at\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  fragment OnboardingFields on OnboardingApplication {\n    id\n    trackingNumber\n    status\n    currentStep\n    completedSteps\n    progress\n    data\n    submittedAt\n    updatedAt\n    employee {\n      id\n      fullName\n      position {\n        title\n      }\n      department {\n        name\n      }\n    }\n    approval {\n      ...ApprovalFields\n    }\n  }\n',
): (typeof documents)['\n  fragment OnboardingFields on OnboardingApplication {\n    id\n    trackingNumber\n    status\n    currentStep\n    completedSteps\n    progress\n    data\n    submittedAt\n    updatedAt\n    employee {\n      id\n      fullName\n      position {\n        title\n      }\n      department {\n        name\n      }\n    }\n    approval {\n      ...ApprovalFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  fragment DocumentFields on HrDocument {\n    id\n    title\n    description\n    category\n    accessLevel\n    version\n    fileName\n    fileSize\n    mimeType\n    downloadUrl\n    updatedAt\n    employee {\n      id\n      fullName\n    }\n  }\n',
): (typeof documents)['\n  fragment DocumentFields on HrDocument {\n    id\n    title\n    description\n    category\n    accessLevel\n    version\n    fileName\n    fileSize\n    mimeType\n    downloadUrl\n    updatedAt\n    employee {\n      id\n      fullName\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation CreateEmployee($input: EmployeeInput!) {\n    createEmployee(input: $input) {\n      id\n      fullName\n    }\n  }\n',
): (typeof documents)['\n  mutation CreateEmployee($input: EmployeeInput!) {\n    createEmployee(input: $input) {\n      id\n      fullName\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation UpdateEmployee($id: ID!, $input: EmployeeInput!) {\n    updateEmployee(id: $id, input: $input) {\n      ...EmployeeSummary\n      phone\n      dateOfBirth\n      gender\n      salary\n      manager {\n        id\n        fullName\n      }\n    }\n  }\n',
): (typeof documents)['\n  mutation UpdateEmployee($id: ID!, $input: EmployeeInput!) {\n    updateEmployee(id: $id, input: $input) {\n      ...EmployeeSummary\n      phone\n      dateOfBirth\n      gender\n      salary\n      manager {\n        id\n        fullName\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation DeactivateEmployee($id: ID!, $terminationDate: String!, $reason: String!) {\n    deactivateEmployee(id: $id, terminationDate: $terminationDate, reason: $reason) {\n      id\n      status\n      terminationDate\n    }\n  }\n',
): (typeof documents)['\n  mutation DeactivateEmployee($id: ID!, $terminationDate: String!, $reason: String!) {\n    deactivateEmployee(id: $id, terminationDate: $terminationDate, reason: $reason) {\n      id\n      status\n      terminationDate\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation SaveDepartment($id: ID, $input: DepartmentInput!) {\n    saveDepartment(id: $id, input: $input) {\n      id\n      name\n      code\n      description\n    }\n  }\n',
): (typeof documents)['\n  mutation SaveDepartment($id: ID, $input: DepartmentInput!) {\n    saveDepartment(id: $id, input: $input) {\n      id\n      name\n      code\n      description\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation CreateLeaveRequest($input: LeaveRequestInput!) {\n    createLeaveRequest(input: $input) {\n      id\n      status\n      message\n    }\n  }\n',
): (typeof documents)['\n  mutation CreateLeaveRequest($input: LeaveRequestInput!) {\n    createLeaveRequest(input: $input) {\n      id\n      status\n      message\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation CancelLeaveRequest($id: ID!) {\n    cancelLeaveRequest(id: $id) {\n      ...LeaveRequestFields\n    }\n  }\n',
): (typeof documents)['\n  mutation CancelLeaveRequest($id: ID!) {\n    cancelLeaveRequest(id: $id) {\n      ...LeaveRequestFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation ApproveRequest($id: ID!, $comment: String) {\n    approveRequest(id: $id, comment: $comment) {\n      ...ApprovalFields\n    }\n  }\n',
): (typeof documents)['\n  mutation ApproveRequest($id: ID!, $comment: String) {\n    approveRequest(id: $id, comment: $comment) {\n      ...ApprovalFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation RejectRequest($id: ID!, $comment: String!) {\n    rejectRequest(id: $id, comment: $comment) {\n      ...ApprovalFields\n    }\n  }\n',
): (typeof documents)['\n  mutation RejectRequest($id: ID!, $comment: String!) {\n    rejectRequest(id: $id, comment: $comment) {\n      ...ApprovalFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation DelegateApproval($id: ID!, $employeeId: ID!) {\n    delegateApproval(id: $id, employeeId: $employeeId) {\n      ...ApprovalFields\n    }\n  }\n',
): (typeof documents)['\n  mutation DelegateApproval($id: ID!, $employeeId: ID!) {\n    delegateApproval(id: $id, employeeId: $employeeId) {\n      ...ApprovalFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation CreateJobPosting($input: JobPostingInput!) {\n    createJobPosting(input: $input) {\n      id\n      title\n    }\n  }\n',
): (typeof documents)['\n  mutation CreateJobPosting($input: JobPostingInput!) {\n    createJobPosting(input: $input) {\n      id\n      title\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation UpdateJobPosting($id: ID!, $input: JobPostingInput!) {\n    updateJobPosting(id: $id, input: $input) {\n      id\n      title\n      status\n    }\n  }\n',
): (typeof documents)['\n  mutation UpdateJobPosting($id: ID!, $input: JobPostingInput!) {\n    updateJobPosting(id: $id, input: $input) {\n      id\n      title\n      status\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation SubmitApplication($input: ApplicationInput!) {\n    submitApplication(input: $input) {\n      ...JobApplicationFields\n    }\n  }\n',
): (typeof documents)['\n  mutation SubmitApplication($input: ApplicationInput!) {\n    submitApplication(input: $input) {\n      ...JobApplicationFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation MoveApplicationStage($id: ID!, $stage: ApplicationStage!, $note: String) {\n    moveApplicationStage(id: $id, stage: $stage, note: $note) {\n      ...JobApplicationFields\n    }\n  }\n',
): (typeof documents)['\n  mutation MoveApplicationStage($id: ID!, $stage: ApplicationStage!, $note: String) {\n    moveApplicationStage(id: $id, stage: $stage, note: $note) {\n      ...JobApplicationFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation ScheduleInterview($id: ID!, $interviewAt: String!) {\n    scheduleInterview(id: $id, interviewAt: $interviewAt) {\n      ...JobApplicationFields\n    }\n  }\n',
): (typeof documents)['\n  mutation ScheduleInterview($id: ID!, $interviewAt: String!) {\n    scheduleInterview(id: $id, interviewAt: $interviewAt) {\n      ...JobApplicationFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation StartOnboarding($employeeId: ID) {\n    startOnboarding(employeeId: $employeeId) {\n      id\n      trackingNumber\n    }\n  }\n',
): (typeof documents)['\n  mutation StartOnboarding($employeeId: ID) {\n    startOnboarding(employeeId: $employeeId) {\n      id\n      trackingNumber\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation SaveOnboardingDraft($id: ID!, $step: Int!, $data: String!, $validate: Boolean) {\n    saveOnboardingDraft(id: $id, step: $step, data: $data, validate: $validate) {\n      ...OnboardingFields\n    }\n  }\n',
): (typeof documents)['\n  mutation SaveOnboardingDraft($id: ID!, $step: Int!, $data: String!, $validate: Boolean) {\n    saveOnboardingDraft(id: $id, step: $step, data: $data, validate: $validate) {\n      ...OnboardingFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation SubmitOnboarding($id: ID!) {\n    submitOnboarding(id: $id) {\n      ...OnboardingFields\n    }\n  }\n',
): (typeof documents)['\n  mutation SubmitOnboarding($id: ID!) {\n    submitOnboarding(id: $id) {\n      ...OnboardingFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation EnrollBenefits($input: EnrollmentInput!) {\n    enrollBenefits(input: $input) {\n      id\n      status\n      coverageLevel\n      monthlyCost\n    }\n  }\n',
): (typeof documents)['\n  mutation EnrollBenefits($input: EnrollmentInput!) {\n    enrollBenefits(input: $input) {\n      id\n      status\n      coverageLevel\n      monthlyCost\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation CreateDocument($input: DocumentInput!) {\n    createDocument(input: $input) {\n      ...DocumentFields\n    }\n  }\n',
): (typeof documents)['\n  mutation CreateDocument($input: DocumentInput!) {\n    createDocument(input: $input) {\n      ...DocumentFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation UpdateDocument($id: ID!, $input: DocumentUpdateInput!) {\n    updateDocument(id: $id, input: $input) {\n      ...DocumentFields\n    }\n  }\n',
): (typeof documents)['\n  mutation UpdateDocument($id: ID!, $input: DocumentUpdateInput!) {\n    updateDocument(id: $id, input: $input) {\n      ...DocumentFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation MarkNotificationRead($id: ID!) {\n    markNotificationRead(id: $id) {\n      id\n      read\n    }\n  }\n',
): (typeof documents)['\n  mutation MarkNotificationRead($id: ID!) {\n    markNotificationRead(id: $id) {\n      id\n      read\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation MarkAllNotificationsRead {\n    markAllNotificationsRead\n  }\n',
): (typeof documents)['\n  mutation MarkAllNotificationsRead {\n    markAllNotificationsRead\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation UpdateNotificationPreferences($emailNotifications: Boolean!) {\n    updateNotificationPreferences(emailNotifications: $emailNotifications) {\n      id\n      emailNotifications\n    }\n  }\n',
): (typeof documents)['\n  mutation UpdateNotificationPreferences($emailNotifications: Boolean!) {\n    updateNotificationPreferences(emailNotifications: $emailNotifications) {\n      id\n      emailNotifications\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation AssignRoles($userId: ID!, $roles: [String!]!) {\n    assignRoles(userId: $userId, roles: $roles) {\n      id\n      roles\n    }\n  }\n',
): (typeof documents)['\n  mutation AssignRoles($userId: ID!, $roles: [String!]!) {\n    assignRoles(userId: $userId, roles: $roles) {\n      id\n      roles\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation UpdateSystemSettings($input: SystemSettingsInput!) {\n    updateSystemSettings(input: $input) {\n      annualLeaveDays\n      sickLeaveDays\n      personalLeaveDays\n      carryOverMaxDays\n      escalationDays\n      openEnrollmentStart\n      openEnrollmentEnd\n      newHireEnrollmentDays\n      holidays {\n        date\n        name\n      }\n    }\n  }\n',
): (typeof documents)['\n  mutation UpdateSystemSettings($input: SystemSettingsInput!) {\n    updateSystemSettings(input: $input) {\n      annualLeaveDays\n      sickLeaveDays\n      personalLeaveDays\n      carryOverMaxDays\n      escalationDays\n      openEnrollmentStart\n      openEnrollmentEnd\n      newHireEnrollmentDays\n      holidays {\n        date\n        name\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation ApproveLeaveRequest($id: ID!, $comment: String) {\n    approveLeaveRequest(id: $id, comment: $comment) {\n      ...LeaveRequestFields\n    }\n  }\n',
): (typeof documents)['\n  mutation ApproveLeaveRequest($id: ID!, $comment: String) {\n    approveLeaveRequest(id: $id, comment: $comment) {\n      ...LeaveRequestFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation RejectLeaveRequest($id: ID!, $comment: String!) {\n    rejectLeaveRequest(id: $id, comment: $comment) {\n      ...LeaveRequestFields\n    }\n  }\n',
): (typeof documents)['\n  mutation RejectLeaveRequest($id: ID!, $comment: String!) {\n    rejectLeaveRequest(id: $id, comment: $comment) {\n      ...LeaveRequestFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query AuditLogs($action: String, $offset: Int, $limit: Int) {\n    auditLogs(action: $action, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        action\n        actor\n        targetType\n        targetId\n        message\n        ip\n        createdAt\n      }\n    }\n  }\n',
): (typeof documents)['\n  query AuditLogs($action: String, $offset: Int, $limit: Int) {\n    auditLogs(action: $action, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        action\n        actor\n        targetType\n        targetId\n        message\n        ip\n        createdAt\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query SystemUsers($search: String, $offset: Int, $limit: Int) {\n    systemUsers(search: $search, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        name\n        email\n        roles\n        active\n        lastAccess\n        employee {\n          id\n          fullName\n        }\n      }\n    }\n    roles {\n      id\n      label\n    }\n  }\n',
): (typeof documents)['\n  query SystemUsers($search: String, $offset: Int, $limit: Int) {\n    systemUsers(search: $search, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        name\n        email\n        roles\n        active\n        lastAccess\n        employee {\n          id\n          fullName\n        }\n      }\n    }\n    roles {\n      id\n      label\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query SystemSettings {\n    systemSettings {\n      annualLeaveDays\n      sickLeaveDays\n      personalLeaveDays\n      carryOverMaxDays\n      escalationDays\n      openEnrollmentStart\n      openEnrollmentEnd\n      newHireEnrollmentDays\n      holidays {\n        date\n        name\n      }\n    }\n  }\n',
): (typeof documents)['\n  query SystemSettings {\n    systemSettings {\n      annualLeaveDays\n      sickLeaveDays\n      personalLeaveDays\n      carryOverMaxDays\n      escalationDays\n      openEnrollmentStart\n      openEnrollmentEnd\n      newHireEnrollmentDays\n      holidays {\n        date\n        name\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query ApprovalInbox($box: ApprovalBox, $status: ApprovalStatus, $offset: Int, $limit: Int) {\n    approvalInbox(box: $box, status: $status, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...ApprovalFields\n      }\n    }\n  }\n',
): (typeof documents)['\n  query ApprovalInbox($box: ApprovalBox, $status: ApprovalStatus, $offset: Int, $limit: Int) {\n    approvalInbox(box: $box, status: $status, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...ApprovalFields\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query BenefitsOverview {\n    benefitsPlans {\n      id\n      name\n      type\n      provider\n      description\n      employeeMonthlyCost\n      employerMonthlyCost\n      eligibleEmploymentTypes\n      minTenureDays\n      ineligibilityReason\n    }\n    benefitEnrollments(includeHistory: true) {\n      id\n      coverageLevel\n      status\n      effectiveDate\n      endDate\n      monthlyCost\n      plan {\n        id\n        name\n        type\n      }\n      dependents {\n        name\n        relationship\n        dateOfBirth\n      }\n    }\n    enrollmentWindow {\n      open\n      reason\n      start\n      end\n    }\n  }\n',
): (typeof documents)['\n  query BenefitsOverview {\n    benefitsPlans {\n      id\n      name\n      type\n      provider\n      description\n      employeeMonthlyCost\n      employerMonthlyCost\n      eligibleEmploymentTypes\n      minTenureDays\n      ineligibilityReason\n    }\n    benefitEnrollments(includeHistory: true) {\n      id\n      coverageLevel\n      status\n      effectiveDate\n      endDate\n      monthlyCost\n      plan {\n        id\n        name\n        type\n      }\n      dependents {\n        name\n        relationship\n        dateOfBirth\n      }\n    }\n    enrollmentWindow {\n      open\n      reason\n      start\n      end\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Documents($filter: DocumentFilter, $offset: Int, $limit: Int) {\n    documents(filter: $filter, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...DocumentFields\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Documents($filter: DocumentFilter, $offset: Int, $limit: Int) {\n    documents(filter: $filter, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...DocumentFields\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query DocumentVersions($id: ID!) {\n    document(id: $id) {\n      id\n      title\n      versions {\n        revisionId\n        version\n        fileName\n        createdAt\n        author\n        log\n        downloadUrl\n      }\n    }\n  }\n',
): (typeof documents)['\n  query DocumentVersions($id: ID!) {\n    document(id: $id) {\n      id\n      title\n      versions {\n        revisionId\n        version\n        fileName\n        createdAt\n        author\n        log\n        downloadUrl\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Employees(\n    $filter: EmployeeFilter\n    $sort: EmployeeSortField\n    $direction: SortDirection\n    $offset: Int\n    $limit: Int\n  ) {\n    employees(filter: $filter, sort: $sort, direction: $direction, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...EmployeeSummary\n        manager {\n          id\n          fullName\n        }\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Employees(\n    $filter: EmployeeFilter\n    $sort: EmployeeSortField\n    $direction: SortDirection\n    $offset: Int\n    $limit: Int\n  ) {\n    employees(filter: $filter, sort: $sort, direction: $direction, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...EmployeeSummary\n        manager {\n          id\n          fullName\n        }\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Employee($id: ID!) {\n    employee(id: $id) {\n      ...EmployeeSummary\n      phone\n      dateOfBirth\n      gender\n      salary\n      terminationDate\n      hasAccount\n      canEdit\n      canViewSensitive\n      manager {\n        id\n        fullName\n        position {\n          title\n        }\n      }\n      directReports {\n        id\n        fullName\n        position {\n          title\n        }\n      }\n      history {\n        id\n        changeType\n        effectiveDate\n        description\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Employee($id: ID!) {\n    employee(id: $id) {\n      ...EmployeeSummary\n      phone\n      dateOfBirth\n      gender\n      salary\n      terminationDate\n      hasAccount\n      canEdit\n      canViewSensitive\n      manager {\n        id\n        fullName\n        position {\n          title\n        }\n      }\n      directReports {\n        id\n        fullName\n        position {\n          title\n        }\n      }\n      history {\n        id\n        changeType\n        effectiveDate\n        description\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query OrganizationOptions {\n    departments {\n      id\n      name\n      code\n    }\n    positions {\n      id\n      title\n      department {\n        id\n      }\n    }\n    locations {\n      id\n      name\n    }\n  }\n',
): (typeof documents)['\n  query OrganizationOptions {\n    departments {\n      id\n      name\n      code\n    }\n    positions {\n      id\n      title\n      department {\n        id\n      }\n    }\n    locations {\n      id\n      name\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Departments {\n    departments {\n      id\n      name\n      code\n      description\n      headcount\n      parent {\n        id\n        name\n      }\n      head {\n        id\n        fullName\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Departments {\n    departments {\n      id\n      name\n      code\n      description\n      headcount\n      parent {\n        id\n        name\n      }\n      head {\n        id\n        fullName\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Positions($departmentId: ID) {\n    positions(departmentId: $departmentId) {\n      id\n      title\n      code\n      grade\n      salaryMin\n      salaryMax\n      department {\n        id\n        name\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Positions($departmentId: ID) {\n    positions(departmentId: $departmentId) {\n      id\n      title\n      code\n      grade\n      salaryMin\n      salaryMax\n      department {\n        id\n        name\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Locations {\n    locations {\n      id\n      name\n      address\n      city\n      state\n      country\n      timezone\n      headcount\n    }\n  }\n',
): (typeof documents)['\n  query Locations {\n    locations {\n      id\n      name\n      address\n      city\n      state\n      country\n      timezone\n      headcount\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query OrganizationChart {\n    organizationChart {\n      id\n      name\n      title\n      department\n      managerId\n      directReportCount\n    }\n  }\n',
): (typeof documents)['\n  query OrganizationChart {\n    organizationChart {\n      id\n      name\n      title\n      department\n      managerId\n      directReportCount\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query LeaveOverview($filter: LeaveFilter, $offset: Int, $limit: Int, $year: Int) {\n    leaveRequests(filter: $filter, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...LeaveRequestFields\n      }\n    }\n    leaveBalance(year: $year) {\n      id\n      leaveType\n      year\n      entitled\n      used\n      pending\n      available\n    }\n  }\n',
): (typeof documents)['\n  query LeaveOverview($filter: LeaveFilter, $offset: Int, $limit: Int, $year: Int) {\n    leaveRequests(filter: $filter, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        ...LeaveRequestFields\n      }\n    }\n    leaveBalance(year: $year) {\n      id\n      leaveType\n      year\n      entitled\n      used\n      pending\n      available\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query TeamCalendar($from: String!, $to: String!, $year: Int) {\n    teamCalendar(from: $from, to: $to) {\n      id\n      leaveType\n      status\n      startDate\n      endDate\n      days\n      employee {\n        id\n        fullName\n      }\n    }\n    holidays(year: $year) {\n      date\n      name\n    }\n  }\n',
): (typeof documents)['\n  query TeamCalendar($from: String!, $to: String!, $year: Int) {\n    teamCalendar(from: $from, to: $to) {\n      id\n      leaveType\n      status\n      startDate\n      endDate\n      days\n      employee {\n        id\n        fullName\n      }\n    }\n    holidays(year: $year) {\n      date\n      name\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Holidays($year: Int) {\n    holidays(year: $year) {\n      date\n      name\n    }\n  }\n',
): (typeof documents)['\n  query Holidays($year: Int) {\n    holidays(year: $year) {\n      date\n      name\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query OnboardingApplications($status: OnboardingStatus, $offset: Int, $limit: Int) {\n    onboardingApplications(status: $status, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        trackingNumber\n        status\n        progress\n        currentStep\n        submittedAt\n        updatedAt\n        employee {\n          id\n          fullName\n          department {\n            name\n          }\n        }\n        approval {\n          id\n          status\n          currentLevel\n          totalLevels\n        }\n      }\n    }\n  }\n',
): (typeof documents)['\n  query OnboardingApplications($status: OnboardingStatus, $offset: Int, $limit: Int) {\n    onboardingApplications(status: $status, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        trackingNumber\n        status\n        progress\n        currentStep\n        submittedAt\n        updatedAt\n        employee {\n          id\n          fullName\n          department {\n            name\n          }\n        }\n        approval {\n          id\n          status\n          currentLevel\n          totalLevels\n        }\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query OnboardingProgress($id: ID) {\n    onboardingProgress(id: $id) {\n      ...OnboardingFields\n    }\n  }\n',
): (typeof documents)['\n  query OnboardingProgress($id: ID) {\n    onboardingProgress(id: $id) {\n      ...OnboardingFields\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query OnboardingOptions {\n    departments {\n      id\n      name\n    }\n    positions {\n      id\n      title\n      department {\n        id\n      }\n    }\n    locations {\n      id\n      name\n    }\n    benefitsPlans {\n      id\n      name\n      type\n      provider\n      employeeMonthlyCost\n    }\n  }\n',
): (typeof documents)['\n  query OnboardingOptions {\n    departments {\n      id\n      name\n    }\n    positions {\n      id\n      title\n      department {\n        id\n      }\n    }\n    locations {\n      id\n      name\n    }\n    benefitsPlans {\n      id\n      name\n      type\n      provider\n      employeeMonthlyCost\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query JobPostings($status: JobStatus, $search: String, $offset: Int, $limit: Int) {\n    jobPostings(status: $status, search: $search, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        reference\n        title\n        description\n        status\n        employmentType\n        openings\n        closingDate\n        salaryMin\n        salaryMax\n        applicationCount\n        createdAt\n        department {\n          id\n          name\n        }\n        position {\n          id\n        }\n        location {\n          id\n          name\n        }\n        hiringManager {\n          id\n          fullName\n        }\n      }\n    }\n  }\n',
): (typeof documents)['\n  query JobPostings($status: JobStatus, $search: String, $offset: Int, $limit: Int) {\n    jobPostings(status: $status, search: $search, offset: $offset, limit: $limit) {\n      total\n      offset\n      limit\n      items {\n        id\n        reference\n        title\n        description\n        status\n        employmentType\n        openings\n        closingDate\n        salaryMin\n        salaryMax\n        applicationCount\n        createdAt\n        department {\n          id\n          name\n        }\n        position {\n          id\n        }\n        location {\n          id\n          name\n        }\n        hiringManager {\n          id\n          fullName\n        }\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query JobApplications($jobId: ID, $stage: ApplicationStage, $search: String, $limit: Int) {\n    jobApplications(jobId: $jobId, stage: $stage, search: $search, limit: $limit) {\n      total\n      items {\n        ...JobApplicationFields\n      }\n    }\n  }\n',
): (typeof documents)['\n  query JobApplications($jobId: ID, $stage: ApplicationStage, $search: String, $limit: Int) {\n    jobApplications(jobId: $jobId, stage: $stage, search: $search, limit: $limit) {\n      total\n      items {\n        ...JobApplicationFields\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Dashboard {\n    dashboardStatistics {\n      scope\n      totalEmployees\n      activeEmployees\n      newHires\n      onLeaveToday\n      pendingApprovals\n      openJobs\n      activeCandidates\n      onboardingInProgress\n      departmentHeadcount {\n        label\n        value\n      }\n      hiresByMonth {\n        label\n        value\n      }\n      recentActivity {\n        id\n        action\n        actor\n        message\n        createdAt\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Dashboard {\n    dashboardStatistics {\n      scope\n      totalEmployees\n      activeEmployees\n      newHires\n      onLeaveToday\n      pendingApprovals\n      openJobs\n      activeCandidates\n      onboardingInProgress\n      departmentHeadcount {\n        label\n        value\n      }\n      hiresByMonth {\n        label\n        value\n      }\n      recentActivity {\n        id\n        action\n        actor\n        message\n        createdAt\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query WorkforceReports {\n    workforceReports {\n      scope\n      headcount\n      turnoverRate\n      headcountByDepartment {\n        label\n        value\n      }\n      headcountByLocation {\n        label\n        value\n      }\n      employmentTypes {\n        label\n        value\n      }\n      genderDistribution {\n        label\n        value\n      }\n      ageBands {\n        label\n        value\n      }\n      hiresByMonth {\n        label\n        value\n      }\n      terminationsByMonth {\n        label\n        value\n      }\n      leaveUtilization {\n        label\n        value\n      }\n      recruitmentFunnel {\n        label\n        value\n      }\n      onboardingStatus {\n        label\n        value\n      }\n    }\n  }\n',
): (typeof documents)['\n  query WorkforceReports {\n    workforceReports {\n      scope\n      headcount\n      turnoverRate\n      headcountByDepartment {\n        label\n        value\n      }\n      headcountByLocation {\n        label\n        value\n      }\n      employmentTypes {\n        label\n        value\n      }\n      genderDistribution {\n        label\n        value\n      }\n      ageBands {\n        label\n        value\n      }\n      hiresByMonth {\n        label\n        value\n      }\n      terminationsByMonth {\n        label\n        value\n      }\n      leaveUtilization {\n        label\n        value\n      }\n      recruitmentFunnel {\n        label\n        value\n      }\n      onboardingStatus {\n        label\n        value\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Viewer {\n    viewer {\n      id\n      name\n      email\n      roles\n      permissions\n      emailNotifications\n      unreadNotifications\n      employee {\n        id\n        fullName\n        firstName\n        employeeNumber\n        position {\n          title\n        }\n        department {\n          name\n        }\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Viewer {\n    viewer {\n      id\n      name\n      email\n      roles\n      permissions\n      emailNotifications\n      unreadNotifications\n      employee {\n        id\n        fullName\n        firstName\n        employeeNumber\n        position {\n          title\n        }\n        department {\n          name\n        }\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query GlobalSearch($term: String!) {\n    search(term: $term, limit: 6) {\n      type\n      id\n      title\n      subtitle\n      url\n    }\n  }\n',
): (typeof documents)['\n  query GlobalSearch($term: String!) {\n    search(term: $term, limit: 6) {\n      type\n      id\n      title\n      subtitle\n      url\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Notifications($unreadOnly: Boolean, $offset: Int, $limit: Int) {\n    notifications(unreadOnly: $unreadOnly, offset: $offset, limit: $limit) {\n      total\n      unread\n      items {\n        id\n        message\n        link\n        type\n        read\n        createdAt\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Notifications($unreadOnly: Boolean, $offset: Int, $limit: Int) {\n    notifications(unreadOnly: $unreadOnly, offset: $offset, limit: $limit) {\n      total\n      unread\n      items {\n        id\n        message\n        link\n        type\n        read\n        createdAt\n      }\n    }\n  }\n'];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> =
  TDocumentNode extends DocumentNode<infer TType, any> ? TType : never;
