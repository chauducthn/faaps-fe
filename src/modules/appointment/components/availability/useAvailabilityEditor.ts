// State management and slot mutations for the weekly availability editor.
//
// Every change is saved automatically: a short pause after the last edit, the windows
// of the days that are switched on are published. There is no Save button.
//
// The backend only stores published windows, so the windows of a day the advisor
// switched off ("paused") are kept in localStorage per advisor. When the editor opens,
// they are merged back in, so switching the day on again restores its times.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/modules/auth/stores/useAuth';
import { useConfigureAvailabilityMutation } from '../../hooks/mutations/useAppointmentMutations';
import type { AvailabilitySlot, IsoWeekday } from '../../types/appointment';
import {
  LATEST_END,
  WEEKDAYS,
  mergeTimeWindows,
  slotsKey,
  sortSlots,
  toMinutes,
} from './availabilityUtils';

/** Wait after the last edit before publishing. */
export const AUTO_SAVE_DELAY = 600;

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

const pausedStorageKey = (userId: string) => `faaps-availability-paused:${userId}`;

function readPaused(userId: string | undefined): AvailabilitySlot[] {
  if (!userId || typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(pausedStorageKey(userId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is AvailabilitySlot =>
        typeof s === 'object' &&
        s !== null &&
        typeof s.dayOfWeek === 'number' &&
        typeof s.startTime === 'string' &&
        typeof s.endTime === 'string',
    );
  } catch {
    return [];
  }
}

function writePaused(userId: string | undefined, slots: AvailabilitySlot[]) {
  if (!userId || typeof window === 'undefined') return;
  try {
    if (slots.length === 0) window.localStorage.removeItem(pausedStorageKey(userId));
    else window.localStorage.setItem(pausedStorageKey(userId), JSON.stringify(sortSlots(slots)));
  } catch {
    // Storage full or blocked: the paused windows just won't survive a reload.
  }
}

/** Published windows plus the paused windows of days that are not published. */
function draftFrom(published: AvailabilitySlot[], paused: AvailabilitySlot[]) {
  const openDays = new Set(published.map((s) => s.dayOfWeek));
  return {
    slots: sortSlots([...published, ...paused.filter((s) => !openDays.has(s.dayOfWeek))]),
    enabled: openDays,
  };
}

export function useAvailabilityEditor(initialSlots?: AvailabilitySlot[]) {
  const userId = useAuth((s) => s.user?.id);
  const initial = useMemo(
    () => draftFrom(initialSlots ?? [], readPaused(userId)),
    // Only the first load seeds the draft; later refetches are our own saves coming back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [slots, setSlots] = useState<AvailabilitySlot[]>(initial.slots);
  const [enabled, setEnabled] = useState<Set<IsoWeekday>>(initial.enabled);
  const [addError, setAddError] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState(() => slotsKey(initialSlots ?? []));
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const loaded = useRef(initialSlots !== undefined);
  const mutation = useConfigureAvailabilityMutation({ silent: true });

  // The template may still be loading when the drawer opens: seed the draft once it lands.
  useEffect(() => {
    if (loaded.current || initialSlots === undefined) return;
    loaded.current = true;
    const next = draftFrom(initialSlots, readPaused(userId));
    setSlots(next.slots);
    setEnabled(next.enabled);
    setSavedKey(slotsKey(initialSlots));
  }, [initialSlots, userId]);

  // Switching a day off keeps its windows in the draft but leaves them out of what is published.
  const publishedSlots = useMemo(() => slots.filter((s) => enabled.has(s.dayOfWeek)), [slots, enabled]);
  const publishedKey = slotsKey(publishedSlots);
  const dirty = publishedKey !== savedKey;

  // Keep the paused windows in storage so they survive closing the drawer or a reload.
  useEffect(() => {
    if (!loaded.current) return;
    writePaused(userId, slots.filter((s) => !enabled.has(s.dayOfWeek)));
  }, [slots, enabled, userId]);

  const publish = useCallback(
    (body: AvailabilitySlot[]) => {
      const key = slotsKey(body);
      setSaveState('saving');
      mutation.mutate(
        { slots: sortSlots(body) },
        {
          onSuccess: () => {
            setSavedKey(key);
            setSaveState('saved');
          },
          onError: () => setSaveState('error'),
        },
      );
    },
    // `mutation` changes identity every render; `mutate` is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mutation.mutate],
  );

  // Auto-save a short while after the last change.
  const pending = useRef<AvailabilitySlot[] | null>(null);
  useEffect(() => {
    if (!loaded.current || !dirty || saveState === 'error') {
      pending.current = null;
      return;
    }
    pending.current = publishedSlots;
    const timer = window.setTimeout(() => {
      pending.current = null;
      publish(publishedSlots);
    }, AUTO_SAVE_DELAY);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publishedKey, savedKey, saveState === 'error']);

  // Closing the drawer before the timer fires still publishes the last change.
  useEffect(
    () => () => {
      if (pending.current) publish(pending.current);
    },
    [publish],
  );

  const retrySave = () => publish(publishedSlots);

  const totalMinutes = useMemo(
    () => publishedSlots.reduce((sum, s) => sum + Math.max(0, toMinutes(s.endTime) - toMinutes(s.startTime)), 0),
    [publishedSlots],
  );

  const grouped = useMemo(() => {
    const map = new Map<IsoWeekday, AvailabilitySlot[]>();
    for (const d of WEEKDAYS) map.set(d.value, []);
    for (const s of slots) map.get(s.dayOfWeek)?.push(s);
    for (const list of map.values()) list.sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
    return map;
  }, [slots]);

  /** Any edit after a failed save tries again. */
  const touch = () => {
    if (saveState === 'error') setSaveState('idle');
  };

  const toggleDay = (day: IsoWeekday) => {
    touch();
    setEnabled((prev) => {
      const next = new Set(prev);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  };

  /**
   * Adds the same window to several weekdays at once.
   *
   * The advisor picks the weekdays, a start time and an end time, then presses "Add".
   * Days that are off are switched on. A new window that touches or overlaps an
   * existing one on the same day is merged into it, so `09:00–12:00` + `12:00–13:00`
   * becomes a single `09:00–13:00` slot instead of two chips.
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

    touch();
    setAddError(null);
    setSlots((prev) => {
      const touched = new Set(days);
      const kept = prev.filter((x) => !touched.has(x.dayOfWeek));
      const merged: AvailabilitySlot[] = [];
      for (const day of days) {
        const existing = prev
          .filter((x) => x.dayOfWeek === day)
          .map((x) => ({ start: x.startTime, end: x.endTime }));
        for (const w of mergeTimeWindows([...existing, { start, end }])) {
          merged.push({ dayOfWeek: day, startTime: w.start, endTime: w.end });
        }
      }
      return sortSlots([...kept, ...merged]);
    });
    setEnabled((prev) => {
      const next = new Set(prev);
      for (const day of days) next.add(day);
      return next;
    });
  };

  const removeSlot = (day: IsoWeekday, start: string) => {
    touch();
    setSlots((s) => s.filter((x) => !(x.dayOfWeek === day && x.startTime === start)));
  };

  /** Clears every window and closes every day. Returns the previous draft for undo. */
  const handleReset = () => {
    const previous = { slots, enabled };
    touch();
    setSlots([]);
    setEnabled(new Set());
    setAddError(null);
    return previous;
  };

  /** Puts back a draft returned by `handleReset`. */
  const restore = (draft: { slots: AvailabilitySlot[]; enabled: Set<IsoWeekday> }) => {
    touch();
    setSlots(draft.slots);
    setEnabled(new Set(draft.enabled));
  };

  return {
    slots,
    enabled,
    addError,
    dirty,
    totalMinutes,
    grouped,
    saveState: dirty && saveState !== 'error' ? ('saving' as const) : saveState,
    isSaving: mutation.isPending,
    toggleDay,
    addSlotsToDays,
    removeSlot,
    handleReset,
    restore,
    retrySave,
  };
}
