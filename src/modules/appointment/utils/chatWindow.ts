import { formatIsoDay, formatIsoTime } from '@/shared/lib/appointmentDate';

export const CHAT_ENABLE_BEFORE_MS = 5 * 60_000;
export const CHAT_ENABLE_AFTER_MS = 15 * 60_000;

const CLOSED_CHAT_STATUSES = new Set(['COMPLETED', 'NO_SHOW', 'CANCELLED', 'REJECTED', 'EXPIRED']);

export interface ChatWindowState {
  enabled: boolean;
  readOnly: boolean;
  reason: string | null;
}

/**
 * Determines whether appointment chat can accept new messages.
 * Chat is always displayed for CHAT appointments, enabled from 5 minutes before startTime
 * until 15 minutes after endTime for confirmed/active sessions.
 */
export function getChatWindowState(
  appointment: { status: string; startTime: string; endTime: string },
  nowMs: number,
): ChatWindowState {
  const status = String(appointment.status);
  if (CLOSED_CHAT_STATUSES.has(status)) {
    return { enabled: false, readOnly: true, reason: 'This appointment chat is read-only.' };
  }
  if (status === 'PENDING') {
    return {
      enabled: false,
      readOnly: false,
      reason: 'Waiting for advisor confirmation. Chat unlocks 5 minutes before the session starts.',
    };
  }
  const startMs = new Date(appointment.startTime).getTime();
  const endMs = new Date(appointment.endTime).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return { enabled: false, readOnly: false, reason: 'Chat is currently unavailable.' };
  }
  const openMs = startMs - CHAT_ENABLE_BEFORE_MS;
  const closeMs = endMs + CHAT_ENABLE_AFTER_MS;
  if (nowMs < openMs) {
    return {
      enabled: false,
      readOnly: false,
      reason: `Chat unlocks 5 minutes before ${formatIsoDay(appointment.startTime)} at ${formatIsoTime(appointment.startTime)}.`,
    };
  }
  if (nowMs > closeMs) {
    return {
      enabled: false,
      readOnly: false,
      reason: 'Chat closed 15 minutes after the session ended.',
    };
  }
  return { enabled: true, readOnly: false, reason: null };
}

