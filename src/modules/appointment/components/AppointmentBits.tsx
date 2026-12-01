// src/components/appointments/AppointmentBits.tsx
import { useEffect, useState } from 'react';
import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { BookingStatus } from '../types/appointment';

const STARTING_SOON_MS = 15 * 60 * 1000;
const ENDING_SOON_MS = 5 * 60 * 1000;
const STATUS_TICK_MS = 30_000;

/** Brand = upcoming/active advising, success = completed, warning = pending/ending/awaiting, danger = rejected/no-show. */
const STATUS_TONES: Record<BookingStatus, StatusPillTone> = {
  PENDING: 'warning',
  ACCEPTED: 'brand',
  EXPIRED: 'neutral',
  AWAITING_REPORT: 'warning',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
  COMPLETED: 'success',
  NO_SHOW: 'danger',
};

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  PENDING: 'Pending',
  ACCEPTED: 'Coming soon',
  EXPIRED: 'Expired',
  AWAITING_REPORT: 'Awaiting report',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  COMPLETED: 'Completed',
  NO_SHOW: 'No-show',
};

interface AcceptedDisplay {
  label: string;
  tone: StatusPillTone;
  dotClass?: string;
}

function resolveAcceptedDisplay(startTime?: string, endTime?: string, nowMs: number = Date.now()): AcceptedDisplay {
  if (!startTime) return { label: BOOKING_STATUS_LABEL.ACCEPTED, tone: 'brand' };
  const startMs = new Date(startTime).getTime();
  if (Number.isNaN(startMs)) return { label: BOOKING_STATUS_LABEL.ACCEPTED, tone: 'brand' };
  const endMs = endTime ? new Date(endTime).getTime() : Number.NaN;

  if (!Number.isNaN(endMs) && nowMs > endMs) {
    return { label: 'Needs review', tone: 'warning' };
  }
  if (nowMs >= startMs) {
    if (!Number.isNaN(endMs) && endMs - nowMs <= ENDING_SOON_MS) {
      return { label: 'Ending soon', tone: 'warning', dotClass: 'bg-amber-500' };
    }
    return { label: 'Advising', tone: 'brand', dotClass: 'bg-brand' };
  }
  if (startMs - nowMs <= STARTING_SOON_MS) {
    return { label: 'Starting soon', tone: 'brand' };
  }
  return { label: BOOKING_STATUS_LABEL.ACCEPTED, tone: 'brand' };
}

export function BookingStatusBadge({
  status,
  startTime,
  endTime,
  className,
}: {
  status: BookingStatus;
  startTime?: string;
  endTime?: string;
  className?: string;
}) {
  const trackTime = status === 'ACCEPTED' && Boolean(startTime);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!trackTime) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), STATUS_TICK_MS);
    return () => window.clearInterval(id);
  }, [trackTime, startTime, endTime]);

  if (status === 'ACCEPTED') {
    const display = resolveAcceptedDisplay(startTime, endTime, nowMs);
    return (
      <StatusPill
        tone={display.tone}
        className={className}
        icon={
          display.dotClass ? (
            <span
              aria-hidden
              className={cn('inline-block size-1.5 rounded-full motion-safe:animate-pulse', display.dotClass)}
            />
          ) : undefined
        }
      >
        {display.label}
      </StatusPill>
    );
  }

  return (
    <StatusPill tone={STATUS_TONES[status]} className={className}>
      {BOOKING_STATUS_LABEL[status]}
    </StatusPill>
  );
}
