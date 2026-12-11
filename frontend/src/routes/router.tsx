import { lazy, type ReactNode } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { AppLayout } from '@/layouts/AppLayout';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import LoginPage from '@/features/auth/LoginPage';
import { NotFoundPage } from '@/components/common/StatusPages';
import { P, type Permission } from '@/utils/permissions';

// Route-level code splitting: each feature is downloaded on first visit.
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'));
const EmployeesPage = lazy(() => import('@/features/employees/EmployeesPage'));
const EmployeeDetailPage = lazy(() => import('@/features/employees/EmployeeDetailPage'));
const EmployeeFormPage = lazy(() => import('@/features/employees/EmployeeFormPage'));
const OrganizationPage = lazy(() => import('@/features/organization/OrganizationPage'));
const OrgChartPage = lazy(() => import('@/features/organization/OrgChartPage'));
const RecruitmentPage = lazy(() => import('@/features/recruitment/RecruitmentPage'));
const OnboardingPage = lazy(() => import('@/features/onboarding/OnboardingPage'));
const OnboardingWizardPage = lazy(() => import('@/features/onboarding/OnboardingWizardPage'));
const LeavePage = lazy(() => import('@/features/leave/LeavePage'));
const LeaveRequestPage = lazy(() => import('@/features/leave/LeaveRequestPage'));
const LeaveCalendarPage = lazy(() => import('@/features/leave/LeaveCalendarPage'));
const BenefitsPage = lazy(() => import('@/features/benefits/BenefitsPage'));
const DocumentsPage = lazy(() => import('@/features/documents/DocumentsPage'));
const ApprovalsPage = lazy(() => import('@/features/approvals/ApprovalsPage'));
const NotificationsPage = lazy(() => import('@/features/notifications/NotificationsPage'));
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage'));
const AdminPage = lazy(() => import('@/features/admin/AdminPage'));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));

const guard = (element: ReactNode, permission?: Permission[]) => (
  <ProtectedRoute permission={permission}>{element}</ProtectedRoute>
);

export const routes = [
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: guard(<AppLayout />),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'employees', element: <EmployeesPage /> },
      { path: 'employees/new', element: guard(<EmployeeFormPage />, [P.manageEmployees]) },
      { path: 'employees/:id', element: <EmployeeDetailPage /> },
      { path: 'employees/:id/edit', element: guard(<EmployeeFormPage />, [P.manageEmployees]) },
      { path: 'departments', element: <OrganizationPage tab="departments" /> },
      { path: 'positions', element: <OrganizationPage tab="positions" /> },
      { path: 'locations', element: <OrganizationPage tab="locations" /> },
      { path: 'organization-chart', element: <OrgChartPage /> },
      {
        path: 'recruitment',
        element: guard(<RecruitmentPage tab="pipeline" />, [P.manageRecruitment, P.viewJobPostings]),
      },
      {
        path: 'recruitment/jobs',
        element: guard(<RecruitmentPage tab="jobs" />, [P.manageRecruitment, P.viewJobPostings]),
      },
      {
        path: 'recruitment/candidates',
        element: guard(<RecruitmentPage tab="pipeline" />, [P.manageRecruitment]),
      },
      { path: 'onboarding', element: <OnboardingPage /> },
      { path: 'onboarding/:id', element: <OnboardingWizardPage /> },
      { path: 'leave', element: <LeavePage /> },
      { path: 'leave/new', element: <LeaveRequestPage /> },
      { path: 'leave/calendar', element: <LeaveCalendarPage /> },
      { path: 'benefits', element: <BenefitsPage /> },
      { path: 'documents', element: <DocumentsPage /> },
      { path: 'approvals', element: <ApprovalsPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'reports', element: guard(<ReportsPage />, [P.viewReports, P.viewTeamReports]) },
      { path: 'settings', element: guard(<AdminPage />, [P.administer, P.viewAuditLog]) },
      { path: 'profile', element: <ProfilePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
