// Decides which advisor appointments still owe the mandatory consultation report.

import type { AdvisorAppointment } from '../types/appointment';

/** Statuses where the slot has run and the backend accepts (or already holds) a report. */
const REPORTABLE_STATUSES = new Set<string>(['AWAITING_REPORT', 'COMPLETED']);

/** True when the session is over and the advisor has not filed the report yet. */
export function needsAdvisorReport(
  item: Pick<AdvisorAppointment, 'status' | 'endTime' | 'reportSubmittedAt'>,
  nowMs: number,
): boolean {
  if (!REPORTABLE_STATUSES.has(String(item.status))) return false;
  // An API that predates the field omits it (undefined) instead of sending null: never block on missing data.
  if (item.reportSubmittedAt === undefined) return false;
  if (item.reportSubmittedAt) return false;
  const endMs = new Date(item.endTime).getTime();
  return !Number.isNaN(endMs) && endMs <= nowMs;
}

/** The oldest appointment still owing a report, so overdue reports are cleared first. */
export function nextReportDue<T extends Pick<AdvisorAppointment, 'status' | 'endTime' | 'reportSubmittedAt'>>(
  items: readonly T[],
  nowMs: number,
): T | null {
  let oldest: T | null = null;
  for (const item of items) {
    if (!needsAdvisorReport(item, nowMs)) continue;
    if (!oldest || item.endTime.localeCompare(oldest.endTime) < 0) oldest = item;
  }
  return oldest;
}
