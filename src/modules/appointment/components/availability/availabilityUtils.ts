// Constants and time helpers for the weekly availability editor.

import type { AvailabilitySlot, IsoWeekday } from '../../types/appointment';

export interface WeekdayOption {
  value: IsoWeekday;
  short: string;
  full: string;
}

export interface DayDraft {
  start: string;
  duration: number;
}

export const WEEKDAYS: WeekdayOption[] = [
  { value: 1, short: 'Mon', full: 'Monday' },
  { value: 2, short: 'Tue', full: 'Tuesday' },
  { value: 3, short: 'Wed', full: 'Wednesday' },
  { value: 4, short: 'Thu', full: 'Thursday' },
  { value: 5, short: 'Fri', full: 'Friday' },
  { value: 6, short: 'Sat', full: 'Saturday' },
  { value: 7, short: 'Sun', full: 'Sunday' },
];

/**
 * A slot range with the weekdays it spans, e.g. "Tuesday to Thursday · 09:00 – 11:30".
 *
 * A slot that sits on one day reads "Tuesday · 09:00 – 11:30".
 */
export function describeSlotRange(slot: AvailabilitySlot): string {
  const from = WEEKDAYS.find((d) => d.value === slot.dayOfWeek)?.full ?? '—';
  return `${from} · ${slot.startTime} – ${slot.endTime}`;
}

/** The latest end time a slot may reach. */
export const LATEST_END = '20:00';

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** Formats minutes since midnight back to `HH:MM`. */
export function toHHMM(minutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60 - 1, Math.round(minutes)));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
}

/**
 * Merges overlapping or back-to-back time windows on one day.
 *
 * `09:00–12:00` + `12:00–13:00` becomes `09:00–13:00`. Windows with a real gap
 * between them are kept separate.
 */
export function mergeTimeWindows(windows: Array<{ start: string; end: string }>): Array<{ start: string; end: string }> {
  const sorted = [...windows]
    .map((w) => ({ start: toMinutes(w.start), end: toMinutes(w.end) }))
    .filter((w) => w.end > w.start)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const merged: Array<{ start: number; end: number }> = [];
  for (const w of sorted) {
    const last = merged[merged.length - 1];
    if (last && w.start <= last.end) {
      last.end = Math.max(last.end, w.end);
    } else {
      merged.push({ ...w });
    }
  }
  return merged.map((w) => ({ start: toHHMM(w.start), end: toHHMM(w.end) }));
}

/**
 * Normalises what the advisor typed into a `HH:MM` string.
 *
 * Accepts `9`, `9:0`, `09`, `0930`, `09:30` and returns `HH:MM`. Returns an empty
 * string when the text cannot be read as a time, so the caller can keep the raw text
 * while the field still has focus.
 */
export function normalizeTime(raw: string): string {
  const text = raw.trim().replace(/\s/g, '');
  if (!text) return '';

  const withColon = text.includes(':') ? text : text.length <= 2 ? `${text}:00` : `${text.slice(0, -2)}:${text.slice(-2)}`;
  const [hRaw, mRaw] = withColon.split(':');
  const h = Number(hRaw);
  const m = mRaw === undefined ? 0 : Number(mRaw);

  if (!Number.isInteger(h) || !Number.isInteger(m)) return '';
  if (h < 0 || h > 23 || m < 0 || m > 59) return '';

  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** True when the text is a valid `HH:MM` time. */
export function isValidTime(raw: string): boolean {
  return /^\d{2}:\d{2}$/.test(raw) && toMinutes(raw) < 24 * 60;
}

/** Formats a slot as a compact range, e.g. "09:00 – 11:30". */
export function formatSlotRange(slot: AvailabilitySlot): string {
  return `${slot.startTime} – ${slot.endTime}`;
}

/** Minutes covered by a slot; never negative. */
export function slotMinutes(slot: AvailabilitySlot): number {
  return Math.max(0, toMinutes(slot.endTime) - toMinutes(slot.startTime));
}

/** "3 slots" / "1 slot" */
export function slotCountLabel(count: number): string {
  return `${count} slot${count === 1 ? '' : 's'}`;
}

export function sortSlots(slots: AvailabilitySlot[]): AvailabilitySlot[] {
  return [...slots].sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || toMinutes(a.startTime) - toMinutes(b.startTime),
  );
}

export function slotsKey(slots: AvailabilitySlot[]): string {
  return JSON.stringify(sortSlots(slots));
}
