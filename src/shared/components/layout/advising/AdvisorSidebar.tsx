// src/components/layout/advising/AdvisorSidebar.tsx
// Menu điều hướng riêng cho Cố vấn — chia theo phân khu giống AdminSidebar.
//
// Mỗi phân khu có label nhỏ xám mờ phía trên; mục đang chờ xử lý hiện badge
// cam FPT để advisor thấy ngay việc cần làm mà không phải mở từng trang.

import { useMemo } from 'react';
import {
  // BookOpen, // dùng lại khi bật lại mục "Academic Search"
  ChartLineUp as ChartNoAxesCombined,
  ClipboardText as ClipboardCheck,
  Tray as Inbox,
  SquaresFour as LayoutDashboard,
  UsersThree,
} from '@phosphor-icons/react';
import {
  PortalSidebar,
  type PortalNavSection,
} from '@/shared/components/layout/portal/PortalLayout';
import { useAdvisorAdvisingRequests } from '@/modules/advising/hooks/queries/useAdvisorQueries';

/** Bộ mục điều hướng gốc — badge được gắn động ở component bên dưới. */
const NAV_SECTIONS: PortalNavSection[] = [
  {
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
        label: 'Student Management',
        to: '/advisor/outreach',
        icon: UsersThree,
        description: 'View and manage students assigned to you, track academic progress, and reach out.',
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
    title: 'INSIGHTS',
    items: [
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

  const sections = useMemo<PortalNavSection[]>(
    () =>
      NAV_SECTIONS.map((section) => ({
        ...section,
        items: section.items.map((item) => {
          if (item.to === '/advisor/advising-requests') {
            return { ...item, badge: pendingRequests.data?.length ?? 0 };
          }
          return item;
        }),
      })),
    [pendingRequests.data?.length],
  );

  return (
    <PortalSidebar
      navSections={sections}
      homePath="/advisor"
      onNavigate={onNavigate}
    />
  );
}
