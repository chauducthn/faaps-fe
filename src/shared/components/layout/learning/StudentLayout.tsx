// Layout riêng cho Student Portal — thay thế DashboardLayout chung (header "FAAPS | ROLE" của admin).
// Cấu trúc giống AdminLayout: sidebar trái, header sticky, menu overlay trên mobile.

import PortalLayout from '@/shared/components/layout/portal/PortalLayout';
import { STUDENT_NAV_SECTIONS } from './StudentSidebar';
import { StudentHeaderExtra } from './StudentHeader';
import { StudentProfilePanel } from '@/modules/learning/components/StudentProfilePanel';
import { StudentOnboardingModal } from '@/modules/learning/components/StudentOnboardingModal';

export default function StudentLayout() {
    return (
    <PortalLayout
      navSections={STUDENT_NAV_SECTIONS}
      homePath="/student"
      contained
      roleLabel="Student"
      headerExtra={<StudentHeaderExtra />}
      profilePanel={<StudentProfilePanel />}
    >
      {/* First-login setup: blocks the portal until major + specialization are set. */}
      <StudentOnboardingModal />
    </PortalLayout>
  );
}
