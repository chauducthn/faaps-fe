import {
  ChartBar as BarChart3,
  Book,
  Briefcase,
  CalendarCheck,
  ClipboardText as ClipboardCheck,
  Cpu,
  Database,
  Flag,
  GraduationCap,
  SquaresFour as LayoutDashboard,
  Shield,
  Users,
} from '@phosphor-icons/react';
import PortalLayout, { type PortalNavSection } from '../portal/PortalLayout';
import { NotificationBell } from './NotificationBell';
import { AdminProfilePanel } from '../../../../modules/management/components/AdminProfilePanel';

export const ADMIN_NAV_SECTIONS: PortalNavSection[] = [
  {
    items: [
      {
        label: 'Dashboard',
        description: 'System overview and key academic advising metrics.',
        to: '/admin',
        icon: LayoutDashboard,
        end: true,
      },
    ],
  },
  {
    title: 'Users & Advisors',
    items: [
      {
        label: 'User Accounts',
        description: 'Manage student and advisor accounts, access status, and password resets.',
        to: '/admin/users',
        icon: Users,
      },
      {
        label: 'Advisor Assignments',
        description: 'Assign academic advisors to cohorts and monitor advising load.',
        to: '/admin/assignments',
        icon: Briefcase,
      },
    ],
  },
  {
    title: 'Academic Structure',
    items: [
      {
        label: 'Majors & Cohorts',
        description: 'Configure academic majors first, then manage student intake cohorts.',
        to: '/admin/majors',
        icon: GraduationCap,
      },
      {
        label: 'Courses',
        description: 'Maintain course catalogue, prerequisites, and bulk imports.',
        to: '/admin/courses',
        icon: Book,
      },
      {
        label: 'Attendance',
        description: 'Configure attendance thresholds and import attendance records.',
        to: '/admin/attendance',
        icon: ClipboardCheck,
      },
      {
        label: 'Academic Rules',
        description: 'Define FPTU FLM academic policies, credit limits, and probation rules.',
        to: '/admin/rules',
        icon: Shield,
      },
    ],
  },
  {
    title: 'Reports',
    items: [
      {
        label: 'Advising Reports',
        description: 'Review advising engagement and student risk analytics.',
        to: '/admin/reports',
        icon: BarChart3,
      },
      {
        label: 'Appointments',
        description: 'Monitor scheduled and completed advising appointments.',
        to: '/admin/appointments',
        icon: CalendarCheck,
      },
    ],
  },
  {
    title: 'AI',
    items: [
      {
        label: 'AI Configuration',
        description: 'AI models and API keys, the knowledge the AI may quote, and its performance.',
        to: '/admin/ai-config',
        icon: Cpu,
      },
      {
        label: 'Reported Responses',
        description: 'Review and resolve student reports on AI answers.',
        to: '/admin/ai-reports',
        icon: Flag,
      },
    ],
  },
  {
    title: 'System',
    items: [
      {
        label: 'Database',
        description: 'Inspect database table counts and reset all operational data.',
        to: '/admin/database',
        icon: Database,
      },
    ],
  },
];

export default function AdminLayout() {
  return (
    <PortalLayout
      navSections={ADMIN_NAV_SECTIONS}
      homePath="/admin"
      roleLabel="Admin"
      headerExtra={<NotificationBell />}
      contained
      profilePanel={<AdminProfilePanel />}
    />
  );
}
