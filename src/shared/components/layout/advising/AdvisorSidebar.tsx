// src/components/layout/advising/AdvisorSidebar.tsx
// Menu điều hướng riêng cho Cố vấn — chia theo phân khu giống AdminSidebar.
//
// Mỗi phân khu có label nhỏ xám mờ phía trên; mục đang chờ xử lý hiện badge
// cam FPT để advisor thấy ngay việc cần làm mà không phải mở từng trang.

import { useMemo } from 'react';
import {
  // BookOpen, // dùng lại khi bật lại mục "Academic Search"
  Bell,
  CalendarBlank as CalendarDays,
  ChartLineUp as ChartNoAxesCombined,
  ClipboardText as ClipboardCheck,
  Tray as Inbox,
  SquaresFour as LayoutDashboard,
  WarningCircle,
} from '@phosphor-icons/react';
import {
  PortalSidebar,
  type PortalNavSection,
} from '@/shared/components/layout/portal/PortalLayout';
import { useAdvisorAdvisingRequests } from '@/modules/advising/hooks/queries/useAdvisorQueries';
import { useAllAdvisorAppointments } from '@/modules/appointment/hooks/queries/useAppointmentQueries';
import { useAtRiskStudents } from '@/modules/advising/hooks/queries/useAtRiskStudents';
import { isRecentlyContacted } from '@/modules/advising/components/outreach/outreachFormat';

/** Bộ mục điều hướng gốc — badge được gắn động ở component bên dưới. */
const NAV_SECTIONS: PortalNavSection[] = [
  {
    title: 'WORKSPACE',
    items: [
      {
        label: 'Overview',
        to: '/advisor',
        icon: LayoutDashboard,
        end: true,
        description: 'Monitor advisee progress, pending requests, and upcoming sessions.',
      },
    ],
  },
  {
    title: 'ADVISING',
    items: [
      {
        label: 'Advising Requests',
        to: '/advisor/advising-requests',
        icon: Inbox,
        description: 'Review and respond to incoming academic advising requests.',
      },
      {
        label: 'Students to Advise',
        to: '/advisor/outreach',
        icon: WarningCircle,
        description: 'Advisees flagged for high absence or low grades — schedule a meeting or email them.',
      },
      {
        label: 'Study Plan Reviews',
        to: '/advisor/study-plans',
        icon: ClipboardCheck,
        description: 'Review, approve, or give feedback on student study plans.',
      },
    ],
  },
  {
    title: 'APPOINTMENTS',
    items: [
      {
        label: 'Appointments',
        to: '/advisor/appointments',
        icon: CalendarDays,
        description: 'Manage scheduled 1-on-1 advising sessions and consultation notes.',
      },
    ],
  },
  {
    title: 'INSIGHTS',
    items: [
      {
        label: 'Notifications',
        to: '/advisor/notifications',
        icon: Bell,
        description: 'Stay updated on student alerts, requests, and schedule changes.',
      },
      {
        label: 'Reports & Analytics',
        to: '/advisor/reports',
        icon: ChartNoAxesCombined,
        description: 'Track advising coverage, session outcomes, and advisee performance.',
      },
    ],
  },
  // Phân khu "RESOURCES" — tạm ẩn vì BE chưa có endpoint /advisor/academic/*.
  // Xem BE_BACKLOG.md mục "Advisor — Academic Search" để bật lại khi BE sẵn sàng.
  // {
  //   title: 'RESOURCES',
  //   items: [{ label: 'Academic Search', to: '/advisor/academic-lookup', icon: BookOpen }],
  // },
];

/** Bản tĩnh — dùng khi cần khai báo route/label ngoài component. */
export const ADVISOR_NAV_SECTIONS: PortalNavSection[] = NAV_SECTIONS;

export function AdvisorSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pendingRequests = useAdvisorAdvisingRequests({ status: 'PENDING' });
  const appointments = useAllAdvisorAppointments();
  const atRisk = useAtRiskStudents();
  const notContacted = useMemo(
    () => (atRisk.data?.data ?? []).filter((s) => !isRecentlyContacted(s)).length,
    [atRisk.data?.data],
  );

  const pendingAppointments = useMemo(
    () => (appointments.data ?? []).filter((a) => a.status === 'PENDING').length,
    [appointments.data],
  );

  const sections = useMemo<PortalNavSection[]>(
    () =>
      NAV_SECTIONS.map((section) => ({
        ...section,
        items: section.items.map((item) => {
          if (item.to === '/advisor/advising-requests') {
            return { ...item, badge: pendingRequests.data?.length ?? 0 };
          }
          if (item.to === '/advisor/appointments') {
            return { ...item, badge: pendingAppointments };
          }
          if (item.to === '/advisor/outreach') {
            return { ...item, badge: notContacted };
          }
          return item;
        }),
      })),
    [pendingRequests.data?.length, pendingAppointments, notContacted],
  );

  return (
    <PortalSidebar
      navSections={sections}
      homePath="/advisor"
      onNavigate={onNavigate}
    />
  );
}
