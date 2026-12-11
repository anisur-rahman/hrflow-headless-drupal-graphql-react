import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  Briefcase,
  Building2,
  CalendarDays,
  CheckSquare,
  FileText,
  HeartPulse,
  LayoutDashboard,
  Network,
  Settings,
  UserPlus,
  Users,
} from 'lucide-react';
import { P, type Permission } from '@/utils/permissions';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Shown when the viewer has any of these permissions (UX only). */
  permission?: Permission[];
  badge?: 'approvals';
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export const navigation: NavSection[] = [
  {
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: 'Approvals', to: '/approvals', icon: CheckSquare, badge: 'approvals' },
    ],
  },
  {
    title: 'People',
    items: [
      { label: 'Employees', to: '/employees', icon: Users },
      { label: 'Departments', to: '/departments', icon: Building2 },
      { label: 'Organization chart', to: '/organization-chart', icon: Network },
      {
        label: 'Recruitment',
        to: '/recruitment',
        icon: Briefcase,
        permission: [P.manageRecruitment, P.viewJobPostings],
      },
      { label: 'Onboarding', to: '/onboarding', icon: UserPlus },
    ],
  },
  {
    title: 'Self-service',
    items: [
      { label: 'Leave', to: '/leave', icon: CalendarDays },
      { label: 'Benefits', to: '/benefits', icon: HeartPulse },
      { label: 'Documents', to: '/documents', icon: FileText },
    ],
  },
  {
    title: 'Insights',
    items: [
      { label: 'Reports', to: '/reports', icon: BarChart3, permission: [P.viewReports, P.viewTeamReports] },
      {
        label: 'Administration',
        to: '/settings',
        icon: Settings,
        permission: [P.administer, P.viewAuditLog],
      },
    ],
  },
];
