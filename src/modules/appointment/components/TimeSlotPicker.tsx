// src/components/appointments/TimeSlotPicker.tsx
import { useMemo } from 'react';
import { Clock, SunHorizon as Sunrise, Sun, MoonStars as MoonStar } from '@phosphor-icons/react';
import { formatIsoTime, formatSlotRange, slotDurationMinutes } from '../../../shared/lib/appointmentDate';
import type { AvailableSlot } from '../types/appointment';
import { cn } from '@/shared/lib/utils';
import {
  studentEyebrowClass,
  studentPaneClass,
  studentPaneHeaderClass,
  studentPaneScrollClass,
} from '@/shared/components/learning/studentStyles';

interface TimeSlotPickerProps {
  slots: AvailableSlot[];
  /** ISO start time of the chosen slot. */
  value: string | null;
  onChange: (startTime: string) => void;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  /** Sizing from the page, e.g. to fill a workspace column. The slots scroll inside. */
  className?: string;
}

interface SlotGroup {
  id: string;
  label: string;
  icon: typeof Sunrise;
  slots: AvailableSlot[];
}

function periodOf(startIso: string): 'morning' | 'afternoon' | 'evening' {
  const h = new Date(startIso).getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

/**
 * Free slots of one day, rendered as start–end range buttons grouped by period.
 * Duration is computed from startTime/endTime (backend source of truth),
 * not hardcoded — so a 30-min slot shows "09:00 – 09:30 · 30 min",
 * and an irregular slot (e.g. 39 min) still displays correctly.
 */
export function TimeSlotPicker({ slots, value, onChange, isLoading, isError, onRetry, className }: TimeSlotPickerProps) {
  const sorted = useMemo(
    () => [...slots].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [slots],
  );

  const durations = useMemo(
    () => sorted.map((s) => slotDurationMinutes(s.startTime, s.endTime)),
    [sorted],
  );

  // Most common duration, e.g. 30 — shown in the header when consistent.
  const commonDuration = useMemo(() => {
    const valid = durations.filter((d): d is number => d != null);
    if (valid.length === 0) return null;
    const freq = new Map<number, number>();
    for (const d of valid) freq.set(d, (freq.get(d) ?? 0) + 1);
    let best: number | null = null;
    let bestCount = 0;
    for (const [d, c] of freq) {
      if (c > bestCount) {
        best = d;
        bestCount = c;
      }
    }
    return bestCount === valid.length ? best : null;
  }, [durations]);

  const groups = useMemo<SlotGroup[]>(() => {
    const morning = sorted.filter((s) => periodOf(s.startTime) === 'morning');
    const afternoon = sorted.filter((s) => periodOf(s.startTime) === 'afternoon');
    const evening = sorted.filter((s) => periodOf(s.startTime) === 'evening');
    return [
      { id: 'morning', label: 'Morning', icon: Sunrise, slots: morning },
      { id: 'afternoon', label: 'Afternoon', icon: Sun, slots: afternoon },
      { id: 'evening', label: 'Evening', icon: MoonStar, slots: evening },
    ].filter((g) => g.slots.length > 0);
  }, [sorted]);

  if (isError) {
    return (
      <div className={cn('flex flex-col items-center justify-center gap-2 rounded-lg border border-line bg-white p-8 text-center shadow-2xs', className)}>
        <p className="text-sm text-ink-muted">Could not load the available slots.</p>
        <button
          type="button"
          onClick={onRetry}
          className="text-[13px] font-semibold text-brand-ink transition-colors hover:underline"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className={cn(studentPaneClass, className)}>
      <div className={studentPaneHeaderClass}>
        <p className={cn(studentEyebrowClass, 'flex items-center gap-1.5')}>
          <Clock className="size-3.5" aria-hidden />
          Available times
        </p>
        {!isLoading && sorted.length > 0 && (
          <p className="text-[11px] font-semibold tabular-nums text-ink-subtle">
            {sorted.length} free
            {commonDuration != null && <span> · {commonDuration} min each</span>}
          </p>
        )}
      </div>

      <div className={cn(studentPaneScrollClass, 'p-4')}>
      {isLoading ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[52px] animate-pulse rounded-md bg-line-soft" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <p className="rounded-md bg-surface-page px-4 py-6 text-center text-sm text-ink-muted">
          No free slots on this date. Please pick another day.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((group) => {
            const Icon = group.icon;
            return (
              <div key={group.id}>
                <p className={cn(studentEyebrowClass, 'flex items-center gap-1.5')}>
                  <Icon className="size-3.5" aria-hidden />
                  {group.label}
                  <span className="font-medium normal-case tabular-nums text-ink-muted">· {group.slots.length}</span>
                </p>
                <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2">
                  {group.slots.map((slot) => {
                    const active = value === slot.startTime;
                    const minutes = slotDurationMinutes(slot.startTime, slot.endTime);
                    return (
                      <button
                        key={slot.startTime}
                        type="button"
                        onClick={() => onChange(slot.startTime)}
                        aria-pressed={active}
                        title={`${formatSlotRange(slot.startTime, slot.endTime)}${minutes != null ? ` (${minutes} minutes)` : ''}`}
                        className={cn(
                          'flex flex-col items-center rounded-md border px-2 py-2 transition-colors',
                          active
                            ? 'border-brand bg-brand text-white'
                            : 'border-line bg-white text-ink-primary hover:border-brand/40 hover:bg-brand-soft/40',
                        )}
                      >
                        <span className="text-[13px] font-semibold leading-tight">
                          {formatIsoTime(slot.startTime)}
                        </span>
                        <span
                          className={cn(
                            'mt-0.5 text-[11px] font-medium leading-tight',
                            active ? 'text-white/85' : 'text-ink-muted',
                          )}
                        >
                          – {formatIsoTime(slot.endTime)}
                          {minutes != null && (
                            <span
                              className={cn(
                                'ml-1 rounded-sm px-1.5 py-px text-[10px] font-semibold',
                                active ? 'bg-white/20 text-white' : 'bg-surface-page text-ink-subtle',
                              )}
                            >
                              {minutes}m
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
}
