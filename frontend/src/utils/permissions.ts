/** Permission names exposed by Drupal (hrflow_* modules). */
export const P = {
  viewAllEmployees: 'view all employees',
  viewSensitive: 'view sensitive employee data',
  manageEmployees: 'manage employees',
  manageOrganization: 'manage organization',
  manageLeave: 'manage leave',
  processHrApprovals: 'process hr approvals',
  viewAllApprovals: 'view all approvals',
  manageRecruitment: 'manage recruitment',
  viewJobPostings: 'view job postings',
  manageOnboarding: 'manage onboarding',
  manageBenefits: 'manage benefits',
  manageDocuments: 'manage documents',
  uploadFiles: 'upload files',
  viewReports: 'view reports',
  viewTeamReports: 'view team reports',
  administer: 'administer hrflow',
  viewAuditLog: 'view audit log',
} as const;

export type Permission = (typeof P)[keyof typeof P];
