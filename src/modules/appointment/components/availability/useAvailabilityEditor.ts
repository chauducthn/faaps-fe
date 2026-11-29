// State management and slot mutations for the weekly availability editor.

import { useEffect, useMemo, useState } from 'react';
import { useConfigureAvailabilityMutation } from '../../hooks/mutations/useAppointmentMutations';
import type { AvailabilitySlot, IsoWeekday } from '../../types/appointment';
import {
  LATEST_END,
  WEEKDAYS,
  slotsKey,
  sortSlots,
  toMinutes,
} from './availabilityUtils';

/** Short weekday names, used in the messages of the multi-day add flow. */
const WEEKDAY_LABEL: Record<number, string> = Object.fromEntries(
  WEEKDAYS.map((d) => [d.value, d.short]),
);

export function useAvailabilityEditor(initialSlots?: AvailabilitySlot[]) {
  const [slots, setSlots] = useState<AvailabilitySlot[]>(sortSlots(initialSlots ?? []));
  const [enabled, setEnabled] = useState<Set<IsoWeekday>>(
    new Set((initialSlots ?? []).map((s) => s.dayOfWeek)),
  );
  const [addError, setAddError] = useState<string | null>(null);
  const mutation = useConfigureAvailabilityMutation();

  useEffect(() => {
    setSlots(sortSlots(initialSlots ?? []));
    setEnabled(new Set((initialSlots ?? []).map((s) => s.dayOfWeek)));
    setAddError(null);
  }, [initialSlots ? slotsKey(initialSlots) : 'empty']); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = useMemo(() => slotsKey(slots) !== slotsKey(initialSlots ?? []), [slots, initialSlots]);

  const totalMinutes = useMemo(
    () => slots.reduce((sum, s) => sum + Math.max(0, toMinutes(s.endTime) - toMinutes(s.startTime)), 0),
    [slots],
  );

  const grouped = useMemo(() => {
    const map = new Map<IsoWeekday, AvailabilitySlot[]>();
    for (const d of WEEKDAYS) map.set(d.value, []);
    for (const s of slots) map.get(s.dayOfWeek)?.push(s);
    for (const list of map.values()) list.sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
    return map;
  }, [slots]);

  const toggleDay = (day: IsoWeekday) => {
    setEnabled((prev) => {
      const next = new Set(prev);
      if (next.has(day)) {
        next.delete(day);
        setSlots((s) => s.filter((x) => x.dayOfWeek !== day));
      } else {
        next.add(day);
      }
      return next;
    });
  };

  /**
   * Adds the same window to several weekdays at once.
   *
   * The advisor picks the weekdays, a start time and an end time, then presses "Add".
   * Days that are off are switched on; days that would overlap an existing slot are
   * reported and skipped.
   */
  const addSlotsToDays = (days: IsoWeekday[], start: string, end: string) => {
    const ns = toMinutes(start);
    const ne = toMinutes(end);

    if (ne <= ns) {
      setAddError('The end time must be after the start time.');
      return;
    }

    if (toMinutes(LATEST_END) < ne) {
      setAddError(`The slot ends after ${LATEST_END} — pick an earlier end time.`);
      return;
    }

    const conflicts: string[] = [];
    const additions: AvailabilitySlot[] = [];
    for (const day of days) {
      const existing = grouped.get(day) ?? [];
      const overlaps = existing.some((s) => ns < toMinutes(s.endTime) && ne > toMinutes(s.startTime));
      if (overlaps) {
        conflicts.push(WEEKDAY_LABEL[day]);
        continue;
      }
      additions.push({ dayOfWeek: day, startTime: start, endTime: end });
    }

    if (conflicts.length > 0) {
      setAddError(
        `Skipped ${conflicts.join(', ')} — the window overlaps an existing slot.`,
      );
    } else {
      setAddError(null);
    }

    if (additions.length === 0) return;

    setSlots((s) => sortSlots([...s, ...additions]));
    setEnabled((prev) => {
      const next = new Set(prev);
      for (const day of days) next.add(day);
      return next;
    });
  };

  const removeSlot = (day: IsoWeekday, start: string) =>
    setSlots((s) => s.filter((x) => !(x.dayOfWeek === day && x.startTime === start)));

  /**
   * Copies the slots of one weekday onto the other weekdays of the teaching week.
   */
  const copyDayToWeekdays = (day: IsoWeekday) => {
    const source = grouped.get(day) ?? [];
    if (source.length === 0) return;
    setSlots((prev) => {
      const rest = prev.filter((x) => x.dayOfWeek < 1 || x.dayOfWeek > 5 || x.dayOfWeek === day);
      const copies: AvailabilitySlot[] = [];
      for (let d = 1; d <= 5; d++) {
        if (d === day) continue;
        for (const s of source) {
          copies.push({ dayOfWeek: d as IsoWeekday, startTime: s.startTime, endTime: s.endTime });
        }
      }
      return sortSlots([...rest, ...source, ...copies]);
    });
    setEnabled(new Set([1, 2, 3, 4, 5] as IsoWeekday[]));
  };

  const handleReset = () => {
    setSlots([]);
    setEnabled(new Set());
    setAddError(null);
  };

  const handleSave = () => mutation.mutate({ slots: sortSlots(slots) });

  return {
    slots,
    enabled,
    addError,
    dirty,
    totalMinutes,
    grouped,
    isSaving: mutation.isPending,
    toggleDay,
    addSlotsToDays,
    removeSlot,
    copyDayToWeekdays,
    handleReset,
    handleSave,
  };
}
