// src/modules/advising/components/RequestStatusBadge.tsx
// Ticket status badge for advising requests — shared by the Student and Advisor portals.
// PENDING → warning, IN_PROGRESS → brand, RESOLVED → success, REJECTED → danger, CANCELLED → neutral.

import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { AdvisingRequestStatus } from '@/modules/advising/types/advising';

const TONES: Record<AdvisingRequestStatus, StatusPillTone> = {
  PENDING: 'warning',
  IN_PROGRESS: 'success',
  RESOLVED: 'neutral',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
};

const LABELS: Record<AdvisingRequestStatus, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export function RequestStatusBadge({
  status,
  className,
  cancelledLabel,
}: {
  status: AdvisingRequestStatus;
  className?: string;
  /** Override for CANCELLED — e.g. "Rejected" on the advisor side. */
  cancelledLabel?: string;
}) {
  const label = status === 'CANCELLED' && cancelledLabel ? cancelledLabel : LABELS[status];

  return (
    <StatusPill tone={TONES[status]} className={cn('uppercase tracking-wide', className)}>
      {label}
    </StatusPill>
  );
}
