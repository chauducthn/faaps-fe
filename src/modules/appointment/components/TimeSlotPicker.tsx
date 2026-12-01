// Horizontal time-slot slider with infinite wrap-around arrows, contiguous multi-slot selection,
// and inline date + time range filter bar.
import { useMemo, useRef } from 'react';
import { CalendarBlank, CaretLeft, CaretRight, Clock, X } from '@phosphor-icons/react';
import { formatIsoTime, formatSlotRange, slotDurationMinutes } from '../../../shared/lib/appointmentDate';
import type { AvailableSlot } from '../types/appointment';
import { EMPTY_TIME_WINDOW, hasActiveTimeWindow, type TimeWindow } from '../utils/slotFilter';
import { cn } from '@/shared/lib/utils';
import { studentPaneClass } from '@/shared/components/learning/studentStyles';

interface TimeSlotPickerProps {
  slots: AvailableSlot[];
  /** Total unfiltered slots on the selected date (to explain when the time filter hides everything). */
  unfilteredCount?: number;
  /** Selected date "yyyy-MM-dd" for the inline date input. */
  date?: string;
  onDateChange?: (nextDate: string) => void;
  timeWindow?: TimeWindow;
  /** Optional selected slot range to mirror in the time inputs without filtering out adjacent slots. */
  selectedTimeRange?: TimeWindow;
  onTimeWindowChange?: (next: TimeWindow) => void;
  onClearTimeWindow?: () => void;
  /** Selected contiguous slot ISO start times (multi-slot mode). */
  selectedSlots?: string[];
  onToggleSlot?: (startTime: string) => void;
  /** Single-slot mode (backward compatible for schedule/reschedule modals). */
  value?: string | null;
  onChange?: (startTime: string) => void;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  className?: string;
}

export function TimeSlotPicker({
  slots,
  unfilteredCount,
  date,
  onDateChange,
  timeWindow,
  selectedTimeRange,
  onTimeWindowChange,
  onClearTimeWindow,
  selectedSlots,
  onToggleSlot,
  value,
  onChange,
  isLoading,
  isError,
  onRetry,
  className,
}: TimeSlotPickerProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const sorted = useMemo(
    () => [...slots].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [slots],
  );

  const slideBy = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    if (maxScroll <= 0) return;
    if (direction === 1 && track.scrollLeft >= maxScroll - 8) {
      track.scrollTo({ left: 0, behavior: 'smooth' });
      return;
    }
    if (direction === -1 && track.scrollLeft <= 8) {
      track.scrollTo({ left: maxScroll, behavior: 'smooth' });
      return;
    }
    const pageStep = Math.max(120, Math.round((track.clientWidth + 8) / 2));
    track.scrollBy({ left: direction * pageStep, behavior: 'smooth' });
  };

  if (isError) {
    return (
      <div className={cn('flex flex-col items-center justify-center gap-2 rounded-lg border border-line bg-white p-6 text-center shadow-2xs', className)}>
        <p className="text-sm text-ink-muted">Could not load the available slots.</p>
        <button type="button" onClick={onRetry} className="text-[13px] font-semibold text-brand-ink hover:underline">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className={cn(studentPaneClass, className)}>
      {(onDateChange || onTimeWindowChange) && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-line-soft px-4 py-2.5">
          <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Available time slots</h2>

          <div className="flex flex-wrap items-center gap-2">
            {onDateChange && (
              <div className="flex items-center gap-1.5">
                <CalendarBlank className="size-4 text-ink-subtle" aria-hidden />
                <input
                  type="date"
                  aria-label="Preferred date"
                  value={date ?? ''}
                  onChange={(e) => {
                    if (e.target.value) onDateChange(e.target.value);
                  }}
                  className="h-8 rounded-md border border-line bg-white px-2.5 text-[13px] tabular-nums text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                />
              </div>
            )}

            {onTimeWindowChange && (
              <div className="flex items-center gap-1.5">
                <Clock className="size-4 text-ink-subtle" aria-hidden />
                <input
                  type="time"
                  aria-label="Preferred start time"
                  value={hasActiveTimeWindow(selectedTimeRange) ? selectedTimeRange!.from : (timeWindow?.from ?? '')}
                  onChange={(e) => onTimeWindowChange({ from: e.target.value, to: timeWindow?.to ?? '' })}
                  className="h-8 rounded-md border border-line bg-white px-2.5 text-[13px] tabular-nums text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                />
                <span className="text-xs text-ink-subtle">–</span>
                <input
                  type="time"
                  aria-label="Preferred end time"
                  value={hasActiveTimeWindow(selectedTimeRange) ? selectedTimeRange!.to : (timeWindow?.to ?? '')}
                  onChange={(e) => onTimeWindowChange({ from: timeWindow?.from ?? '', to: e.target.value })}
                  className="h-8 rounded-md border border-line bg-white px-2.5 text-[13px] tabular-nums text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                />
                <button
                  type="button"
                  aria-label="Clear time range"
                  disabled={!hasActiveTimeWindow(timeWindow) && !hasActiveTimeWindow(selectedTimeRange)}
                  onClick={() => (onClearTimeWindow ? onClearTimeWindow() : onTimeWindowChange(EMPTY_TIME_WINDOW))}
                  className="inline-flex size-8 items-center justify-center rounded-md border border-line bg-white text-ink-muted hover:bg-surface-hover hover:text-ink-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-ink-muted"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex h-[80px] shrink-0 items-center px-4">
        {isLoading ? (
          <div className="flex w-full gap-2 overflow-hidden">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-[52px] w-[calc((100%-40px)/6)] shrink-0 animate-pulse rounded-md bg-line-soft" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="flex w-full items-center justify-center gap-2 rounded-md bg-surface-page px-4 py-3 text-center text-xs text-ink-muted">
            <p className="truncate">
              {hasActiveTimeWindow(timeWindow) && (unfilteredCount ?? 0) > 0
                ? `No slots in this time range (${unfilteredCount} at other times).`
                : 'No free slots on this date.'}
            </p>
            {hasActiveTimeWindow(timeWindow) && onClearTimeWindow && (
              <button
                type="button"
                onClick={onClearTimeWindow}
                className="shrink-0 font-semibold text-brand hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        ) : (
          <div className="flex w-full items-center gap-2">
            <button
              type="button"
              aria-label="Scroll slots left"
              onClick={() => slideBy(-1)}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-white text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary"
            >
              <CaretLeft className="size-4" aria-hidden />
            </button>

            <div
              ref={trackRef}
              className="relative flex min-w-0 flex-1 snap-x snap-mandatory gap-2 overflow-x-auto scroll-smooth py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {sorted.map((slot) => {
                const active = selectedSlots ? selectedSlots.includes(slot.startTime) : value === slot.startTime;
                const minutes = slotDurationMinutes(slot.startTime, slot.endTime);
                return (
                  <button
                    key={slot.startTime}
                    type="button"
                    onClick={() => (onToggleSlot ? onToggleSlot(slot.startTime) : onChange?.(slot.startTime))}
                    aria-pressed={active}
                    title={`${formatSlotRange(slot.startTime, slot.endTime)}${minutes != null ? ` (${minutes} minutes)` : ''}`}
                    className={cn(
                      'flex w-[calc((100%-24px)/4)] shrink-0 snap-start flex-col items-center rounded-md border px-2 py-2 transition-colors sm:w-[calc((100%-40px)/6)]',
                      active
                        ? 'border-brand bg-brand text-white'
                        : 'border-line bg-white text-ink-primary hover:border-brand/40 hover:bg-brand-soft/40',
                    )}
                  >
                    <span className="text-[13px] font-semibold leading-tight tabular-nums">
                      {formatIsoTime(slot.startTime)}
                    </span>
                    <span
                      className={cn(
                        'mt-0.5 text-[11px] font-medium leading-tight tabular-nums',
                        active ? 'text-white/85' : 'text-ink-muted',
                      )}
                    >
                      – {formatIsoTime(slot.endTime)}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-label="Scroll slots right"
              onClick={() => slideBy(1)}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-white text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary"
            >
              <CaretRight className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
