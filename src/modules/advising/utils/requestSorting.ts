// Smart priority sorting for Advisor Appointments and Advising Ticket queues.

import { toDateKey } from '@/shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../../appointment/types/appointment';
import type { AdvisingRequest } from '../types/advising';

export type AppointmentSortMode = 'smart' | 'time';

const LIVE_LEAD_MS = 15 * 60_000;
const LIVE_ELIGIBLE = new Set(['ACCEPTED', 'SCHEDULED', 'IN_PROGRESS']);

function isLiveNow(item: AdvisorAppointment, nowMs: number): boolean {
  const status = String(item.status);
  if (!LIVE_ELIGIBLE.has(status)) return false;
  if (status === 'IN_PROGRESS') return true;
  const startMs = new Date(item.startTime).getTime();
  const endMs = new Date(item.endTime).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;
  return nowMs >= startMs - LIVE_LEAD_MS && nowMs <= endMs;
}

/**
 * Priority bucket (lower = shown first):
 * 0: Live or starting within 15m
 * 1: Pending upcoming (needs approval before expiring)
 * 2: Awaiting report (needs consultation report within SLA)
 * 3: Accepted upcoming
 * 4: Completed
 * 5: Closed / inactive (NO_SHOW, CANCELLED, REJECTED, EXPIRED, or past open)
 */
function appointmentPriority(item: AdvisorAppointment, nowMs: number): number {
  if (isLiveNow(item, nowMs)) return 0;
  const status = String(item.status);
  const endMs = new Date(item.endTime).getTime();
  const isFuture = !Number.isNaN(endMs) && endMs >= nowMs;

  if (status === 'PENDING' && isFuture) return 1;
  if (status === 'AWAITING_REPORT') return 2;
  if (status === 'ACCEPTED' && isFuture) return 3;
  if (status === 'COMPLETED') return 4;
  return 5;
}

export function matchesAppointmentSearch(item: AdvisorAppointment, keyword: string): boolean {
  if (!keyword) return true;
  return (
    (item.studentName ?? '').toLowerCase().includes(keyword) ||
    (item.studentCode ?? '').toLowerCase().includes(keyword) ||
    (item.reason ?? '').toLowerCase().includes(keyword)
  );
}

export function groupMonthAppointmentsByDay(
  appointments: readonly AdvisorAppointment[],
  year: number,
  monthIdx: number,
  daysInMonth: number,
  sortMode: AppointmentSortMode,
): Map<string, AdvisorAppointment[]> {
  const map = new Map<string, AdvisorAppointment[]>();
  for (let d = 1; d <= daysInMonth; d++) {
    map.set(toDateKey(new Date(year, monthIdx, d)), []);
  }
  for (const appt of appointments) {
    const bucket = map.get(toDateKey(new Date(appt.startTime)));
    if (bucket) bucket.push(appt);
  }
  const nowMs = Date.now();
  for (const [key, bucket] of map.entries()) {
    if (bucket.length > 1) map.set(key, sortAdvisorAppointments(bucket, sortMode, nowMs));
  }
  return map;
}

export function sortAdvisorAppointments(
  items: readonly AdvisorAppointment[],
  mode: AppointmentSortMode,
  nowMs: number = Date.now(),
): AdvisorAppointment[] {
  const copy = [...items];
  if (mode === 'time') {
    return copy.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }
  return copy.sort((a, b) => {
    const rankDiff = appointmentPriority(a, nowMs) - appointmentPriority(b, nowMs);
    if (rankDiff !== 0) return rankDiff;
    const rank = appointmentPriority(a, nowMs);
    if (rank === 2) return a.endTime.localeCompare(b.endTime);
    if (rank >= 4) return b.startTime.localeCompare(a.startTime);
    return a.startTime.localeCompare(b.startTime);
  });
}

/**
 * Orders multi-day groups:
 * - 'time': chronological (day 1 -> 31)
 * - 'smart': Today -> Upcoming days ascending -> Past days descending
 */
export function sortDayGroups<T extends { key: string }>(
  groups: readonly T[],
  mode: AppointmentSortMode,
  now: Date = new Date(),
): T[] {
  const copy = [...groups];
  if (mode === 'time') {
    return copy.sort((a, b) => a.key.localeCompare(b.key));
  }
  const todayKey = toDateKey(now);
  const bucket = (key: string) => (key === todayKey ? 0 : key > todayKey ? 1 : 2);
  return copy.sort((a, b) => {
    const diff = bucket(a.key) - bucket(b.key);
    if (diff !== 0) return diff;
    return bucket(a.key) === 2 ? b.key.localeCompare(a.key) : a.key.localeCompare(b.key);
  });
}

/**
 * Smart priority sort for Advisor ticket rows:
 * - PENDING: same major group first, then oldest createdAt first (FIFO)
 * - IN_PROGRESS: participatedByMe first, then oldest updatedAt first
 * - RESOLVED/closed: newest resolvedAt/updatedAt first
 */
export function sortAdvisingRequests(
  requests: readonly AdvisingRequest[],
  tab: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED',
): AdvisingRequest[] {
  const copy = [...requests];
  if (tab === 'PENDING') {
    return copy.sort((a, b) => {
      const groupDiff = Number(Boolean(b.sameMajorGroup)) - Number(Boolean(a.sameMajorGroup));
      if (groupDiff !== 0) return groupDiff;
      return (a.createdAt ?? '').localeCompare(b.createdAt ?? '');
    });
  }
  if (tab === 'IN_PROGRESS') {
    return copy.sort((a, b) => {
      const mineDiff = Number(Boolean(b.participatedByMe)) - Number(Boolean(a.participatedByMe));
      if (mineDiff !== 0) return mineDiff;
      return (a.updatedAt || a.createdAt || '').localeCompare(b.updatedAt || b.createdAt || '');
    });
  }
  return copy.sort((a, b) => {
    const aTime = a.resolvedAt || a.updatedAt || a.createdAt || '';
    const bTime = b.resolvedAt || b.updatedAt || b.createdAt || '';
    return bTime.localeCompare(aTime);
  });
}
