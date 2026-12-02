// src/components/layout/advising/AdvisorLayout.tsx
// Layout riêng cho Advisor Portal — thay thế DashboardLayout chung.

import PortalLayout from '@/shared/components/layout/portal/PortalLayout';
import { ADVISOR_NAV_SECTIONS } from './AdvisorSidebar';
import { AdvisorHeaderExtra } from './AdvisorHeader';
import { AdvisorProfilePanel } from '@/modules/advising/components/AdvisorProfilePanel';
import { AdvisorAvailabilityProvider } from '@/modules/advising/components/AdvisorAvailabilityButton';
import { PendingReportGate } from '@/modules/appointment/components/feedback/PendingReportGate';

export default function AdvisorLayout() {
  return (
    <AdvisorAvailabilityProvider>
      <PortalLayout
        contained
        navSections={ADVISOR_NAV_SECTIONS}
        homePath="/advisor"
        roleLabel="Advisor"
        headerExtra={<AdvisorHeaderExtra />}
        profilePanel={<AdvisorProfilePanel />}
      />
      {/* Finished sessions must get their consultation report before the advisor can keep working. */}
      <PendingReportGate />
    </AdvisorAvailabilityProvider>
  );
}
