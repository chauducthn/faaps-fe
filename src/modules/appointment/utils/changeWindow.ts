// Mirrors the backend AppointmentChangeWindow: students cannot cancel or reschedule close to the start or during it.

/** Must match AppointmentChangeWindow.MIN_LEAD_MINUTES on the backend (also the minimum booking lead time). */
export const STUDENT_CHANGE_LEAD_MINUTES = 30;

export type StudentChangeLock = 'none' | 'starting-soon' | 'in-session';

export function studentChangeLock(startIso: string, nowMs: number): StudentChangeLock {
  const startMs = new Date(startIso).getTime();
  if (Number.isNaN(startMs)) return 'in-session';
  if (nowMs >= startMs) return 'in-session';
  return startMs - nowMs <= STUDENT_CHANGE_LEAD_MINUTES * 60_000 ? 'starting-soon' : 'none';
}

/** Mirrors AppointmentChangeWindow.STUDENT_CANCELLABLE_STATUS: once accepted, only the advisor can cancel. */
export function studentMayCancel(status: string | null | undefined): boolean {
  return status === 'PENDING';
}
