// Time-window filtering and 3-shift (8h each) classification for appointment slots.

import type { AvailableSlot } from '../types/appointment';

export interface TimeWindow {
  /** "HH:mm" or "" for no lower bound */
  from: string;
  /** "HH:mm" or "" for no upper bound */
  to: string;
}

export const EMPTY_TIME_WINDOW: TimeWindow = { from: '', to: '' };

export type SlotPeriod = 'morning' | 'afternoon' | 'evening';

export const SHIFT_ORDER: SlotPeriod[] = ['morning', 'afternoon', 'evening'];

/**
 * Toggles a shift while guaranteeing the resulting selection is always a non-empty contiguous range
 * (e.g. Morning+Afternoon, Afternoon+Evening, or all 3; never Morning+Evening without Afternoon).
 */
export function toggleContiguousShift(current: SlotPeriod[], clicked: SlotPeriod): SlotPeriod[] {
  const sorted = [...new Set(current)].sort((a, b) => SHIFT_ORDER.indexOf(a) - SHIFT_ORDER.indexOf(b));
  const targetIdx = SHIFT_ORDER.indexOf(clicked);
  if (sorted.length === 0) return [clicked];
  const firstIdx = SHIFT_ORDER.indexOf(sorted[0]);
  const lastIdx = SHIFT_ORDER.indexOf(sorted[sorted.length - 1]);

  if (sorted.includes(clicked)) {
    if (sorted.length === 1) return sorted;
    if (targetIdx === firstIdx || targetIdx === lastIdx) {
      return sorted.filter((s) => s !== clicked);
    }
    return [clicked];
  }

  if (targetIdx === firstIdx - 1 || targetIdx === lastIdx + 1) {
    return [...sorted, clicked].sort((a, b) => SHIFT_ORDER.indexOf(a) - SHIFT_ORDER.indexOf(b));
  }
  return [clicked];
}

export function parseTimeMinutes(hhmm: string): number | null {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function slotStartMinutes(iso: string): number {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}

export function slotEndMinutes(iso: string): number {
  const d = new Date(iso);
  const mins = d.getHours() * 60 + d.getMinutes();
  return mins === 0 ? 24 * 60 : mins;
}

export function hasActiveTimeWindow(window?: TimeWindow): boolean {
  return Boolean(window && (window.from.trim() || window.to.trim()));
}

export function matchesTimeWindow(slot: AvailableSlot, window?: TimeWindow): boolean {
  if (!hasActiveTimeWindow(window)) return true;
  const fromMin = parseTimeMinutes(window!.from);
  const toMin = parseTimeMinutes(window!.to);
  const start = slotStartMinutes(slot.startTime);
  const end = slotEndMinutes(slot.endTime);
  // Match any slot overlapping [from, to) so odd times (e.g. 07:13) snap to the shift containing them (07:00–07:30).
  if (fromMin != null && end <= fromMin) return false;
  if (toMin != null && start >= toMin) return false;
  return true;
}

export function filterSlotsByWindow(slots: AvailableSlot[], window?: TimeWindow): AvailableSlot[] {
  const filtered = hasActiveTimeWindow(window)
    ? slots.filter((s) => matchesTimeWindow(s, window))
    : slots;
  return [...filtered].sort((a, b) => a.startTime.localeCompare(b.startTime));
}

/** Three equal 8-hour shifts covering the full 24-hour day. */
export function classifySlotPeriod(startIso: string): SlotPeriod {
  const h = new Date(startIso).getHours();
  if (h < 8) return 'morning';
  if (h < 16) return 'afternoon';
  return 'evening';
}

function sameInstant(a: string, b: string): boolean {
  return new Date(a).getTime() === new Date(b).getTime();
}

export const MAX_CONTIGUOUS_SLOTS = 4;

/**
 * Toggles a time slot while enforcing a single contiguous range (each slot's endTime === next slot's startTime)
 * up to `maxSlots` (default 4).
 * - Clicking a slot further along (e.g. slot 2 then slot 5) automatically fills all contiguous slots in between
 *   as long as there are no gaps and the total count does not exceed `maxSlots`.
 * - Clicking an edge deselects it; clicking an interior slot collapses to that slot.
 * - If a gap exists between the current selection and the clicked slot, starts a fresh selection at the clicked slot.
 */
export function toggleContiguousSlot(
  selectedStartTimes: string[],
  clickedStartTime: string,
  allSlots: AvailableSlot[],
  maxSlots = MAX_CONTIGUOUS_SLOTS,
): string[] {
  const sortedAll = [...allSlots].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const indexByStart = new Map(sortedAll.map((s, idx) => [s.startTime, idx]));
  const clickedIdx = indexByStart.get(clickedStartTime);
  if (clickedIdx === undefined) return selectedStartTimes;

  const currentIndices = selectedStartTimes
    .map((t) => indexByStart.get(t))
    .filter((i): i is number => i !== undefined)
    .sort((a, b) => a - b);

  if (currentIndices.length === 0) return [clickedStartTime];

  const existingPos = currentIndices.indexOf(clickedIdx);
  if (existingPos >= 0) {
    if (currentIndices.length === 1) return [];
    if (existingPos === 0 || existingPos === currentIndices.length - 1) {
      return currentIndices.filter((_, i) => i !== existingPos).map((i) => sortedAll[i].startTime);
    }
    return [clickedStartTime];
  }

  const startIdx = Math.min(currentIndices[0], clickedIdx);
  const endIdx = Math.max(currentIndices[currentIndices.length - 1], clickedIdx);
  const span = sortedAll.slice(startIdx, endIdx + 1);

  let contiguous = true;
  for (let i = 0; i < span.length - 1; i++) {
    if (!sameInstant(span[i].endTime, span[i + 1].startTime)) {
      contiguous = false;
      break;
    }
  }

  if (!contiguous) return [clickedStartTime];
  if (span.length > maxSlots) return currentIndices.map((i) => sortedAll[i].startTime);
  return span.map((s) => s.startTime);
}
