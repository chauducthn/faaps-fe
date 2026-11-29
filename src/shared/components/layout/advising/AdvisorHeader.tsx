// src/components/layout/advising/AdvisorHeader.tsx
import { AdvisorNotificationBell } from './AdvisorNotificationBell';
import { AdvisorAvailabilityButton } from '@/modules/advising/components/AdvisorAvailabilityButton';

/** Các phần nội dung bên phải của header cố vấn. */
export function AdvisorHeaderExtra() {
  return (
    <div className="flex items-center gap-1">
      <AdvisorNotificationBell />
      <AdvisorAvailabilityButton />
    </div>
  );
}
