// Pure status/selection helpers for the student appointment session workspace.

import { formatIsoDay, formatIsoTime } from '@/shared/lib/appointmentDate';
import type { BookedAppointment } from '../../appointment/types/appointment';

const DUE_LEAD_MS = 15 * 60_000;
const LIVE_STATUSES = new Set(['ACCEPTED', 'SCHEDULED', 'IN_PROGRESS']);
export const UPCOMING_SESSION_STATUSES = new Set(['PENDING', 'ACCEPTED', 'SCHEDULED', 'IN_PROGRESS']);

/** Returns true when a confirmed appointment is in progress or within 15 minutes of starting. */
export function isAppointmentLive(
  appointment: BookedAppointment | null | undefined,
  nowMs: number,
): boolean {
  if (!appointment) return false;
  const status = String(appointment.status);
  if (!LIVE_STATUSES.has(status)) return false;
  if (status === 'IN_PROGRESS') return true;
  const startMs = new Date(appointment.startTime).getTime();
  const endMs = new Date(appointment.endTime).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;
  return nowMs >= startMs - DUE_LEAD_MS && nowMs <= endMs;
}

/**
 * Returns the earliest confirmed appointment currently due or in progress
 * (from 15 minutes before startTime until endTime, or already IN_PROGRESS).
 */
export function findDueAppointment(
  appointments: BookedAppointment[] | undefined,
  nowMs: number,
): BookedAppointment | null {
  if (!appointments?.length) return null;
  const due = appointments.filter((item) => isAppointmentLive(item, nowMs));
  due.sort((a, b) => a.startTime.localeCompare(b.startTime));
  return due[0] ?? null;
}

/** Returns true when an appointment belongs to History (closed status or already past endTime). */
export function isHistoryAppointment(
  appointment: Pick<BookedAppointment, 'status' | 'endTime'>,
  nowMs: number,
): boolean {
  const open = appointment.status === 'PENDING' || appointment.status === 'ACCEPTED';
  if (!open) return true;
  const endMs = new Date(appointment.endTime).getTime();
  return !Number.isNaN(endMs) && endMs < nowMs;
}

/** Returns the nearest upcoming appointment (PENDING/ACCEPTED/etc.) for the View details tab when nothing is due yet. */
export function findNextUpcomingAppointment(
  appointments: BookedAppointment[] | undefined,
  nowMs: number,
): BookedAppointment | null {
  if (!appointments?.length) return null;
  const upcoming = appointments.filter((item) => {
    if (!UPCOMING_SESSION_STATUSES.has(String(item.status))) return false;
    const endMs = new Date(item.endTime).getTime();
    return !Number.isNaN(endMs) && endMs >= nowMs;
  });
  upcoming.sort((a, b) => a.startTime.localeCompare(b.startTime));
  return upcoming[0] ?? null;
}

/** Returns heading and body copy for the upcoming / live non-chat notice card. */
export function getUpcomingSessionNotice(
  item: BookedAppointment,
  mode: string | null,
  live: boolean,
): { heading: string; body: string } {
  if (item.status === 'PENDING') {
    return {
      heading: 'Waiting for advisor confirmation',
      body:
        'Your advisor will review and confirm this booking. ' +
        'Live session access unlocks once confirmed and within 15 minutes of start time.',
    };
  }
  if (live) {
    return mode === 'MEET'
      ? {
          heading: 'Ready to join your Google Meet session',
          body: item.meetingLink
            ? 'Use the Join Meet button in the appointment details panel to enter the video call.'
            : 'Your advisor has not attached a meeting link yet.',
        }
      : {
          heading: 'In-person advising session',
          body: item.location
            ? `Meet your advisor at ${item.location}.`
            : 'Check with your advisor for the exact room or location.',
        };
  }
  return {
    heading: 'Session has not started yet',
    body: `Live session controls unlock 15 minutes before ${formatIsoDay(item.startTime)} at ${formatIsoTime(item.startTime)}.`,
  };
}
