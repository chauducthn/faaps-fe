// src/components/appointments/AppointmentBits.tsx
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { BookingStatus } from '../types/appointment';

/** Status pills use neutral / success / warning / danger only — orange stays the brand accent. */
const STATUS_TONES: Record<BookingStatus, StatusPillTone> = {
  PENDING: 'warning',
  ACCEPTED: 'success',
  EXPIRED: 'neutral',
  AWAITING_REPORT: 'warning',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
  COMPLETED: 'neutral',
  NO_SHOW: 'danger',
};

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  EXPIRED: 'Expired',
  AWAITING_REPORT: 'Awaiting report',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  COMPLETED: 'Completed',
  NO_SHOW: 'No-show',
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <StatusPill tone={STATUS_TONES[status]}>{BOOKING_STATUS_LABEL[status]}</StatusPill>;
}
