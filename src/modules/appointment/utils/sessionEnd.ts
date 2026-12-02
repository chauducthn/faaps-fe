// Mirrors the backend ReportReadiness: when an accepted session may be ended early by filing its report.

import { CHAT_ENABLE_BEFORE_MS } from './chatWindow';

interface EndableSession {
  status: string;
  startTime: string;
  consultationMode?: string | null;
}

/**
 * Chat: once the chat opens (a few minutes before the start). Meet / in person: once the slot has started.
 * The backend additionally requires a real (non-@AI) message for chat sessions.
 */
export function canEndSessionEarly(session: EndableSession, nowMs: number): boolean {
  if (session.status !== 'ACCEPTED') return false;
  const startMs = new Date(session.startTime).getTime();
  if (Number.isNaN(startMs)) return false;
  const opensAt = session.consultationMode?.toUpperCase() === 'CHAT' ? startMs - CHAT_ENABLE_BEFORE_MS : startMs;
  return nowMs >= opensAt;
}
