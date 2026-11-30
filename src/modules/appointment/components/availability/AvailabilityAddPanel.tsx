// Add-slot panel of the weekly availability editor.
//
// The advisor picks the weekdays they want to open, types a start time and an end
// time (HH:MM), then presses "Add". The panel sits above the list of published slots
// so the flow reads top to bottom.

import { ArrowCounterClockwise, Plus } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { LATEST_END, WEEKDAYS, isValidTime, toMinutes } from './availabilityUtils';
import { TimeField } from './TimeField';

const CHIP_CLASS =
  'inline-flex h-8 items-center justify-center rounded-md border text-[12px] font-semibold transition-colors ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40';

interface AvailabilityAddPanelProps {
  /** Weekdays the advisor picked. */
  selectedDays: number[];
  onToggleDay: (day: number) => void;
  start: string;
  onStartChange: (start: string) => void;
  end: string;
  onEndChange: (end: string) => void;
  onAdd: () => void;
  /** Clears every day back to closed. */
  onReset: () => void;
  isAdding: boolean;
  error: string | null | undefined;
}

export function AvailabilityAddPanel({
  selectedDays,
  onToggleDay,
  start,
  onStartChange,
  end,
  onEndChange,
  onAdd,
  onReset,
  isAdding,
  error,
}: AvailabilityAddPanelProps) {
  const startOk = isValidTime(start);
  const endOk = isValidTime(end);
  const inOrder = startOk && endOk && toMinutes(end) > toMinutes(start);
  const pastLatest = endOk && toMinutes(end) > toMinutes(LATEST_END);
  const canAdd = selectedDays.length > 0 && !isAdding && inOrder && !pastLatest;

  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">New slot</p>

      <div className="mt-2 grid grid-cols-7 gap-1" role="group" aria-label="Weekdays">
        {WEEKDAYS.map((day) => {
          const active = selectedDays.includes(day.value);
          return (
            <button
              key={day.value}
              type="button"
              aria-pressed={active}
              aria-label={day.full}
              onClick={() => onToggleDay(day.value)}
              className={cn(
                CHIP_CLASS,
                'w-full px-1',
                active
                  ? 'border-brand bg-brand-soft text-brand-ink ring-1 ring-inset ring-brand/25'
                  : 'border-line bg-white text-ink-secondary hover:bg-surface-hover hover:text-ink-primary',
              )}
            >
              {day.short}
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <TimeField label="From" value={start} onChange={onStartChange} />
        <span aria-hidden className="text-[12px] text-ink-subtle">–</span>
        <TimeField label="To" value={end} onChange={onEndChange} />

        <button
          type="button"
          onClick={onAdd}
          disabled={!canAdd}
          className={cn(
            'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-brand px-4 text-[13px]',
            'font-semibold text-white transition-colors hover:bg-brand-hover',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
            'disabled:cursor-not-allowed disabled:opacity-45',
          )}
        >
          <Plus className="size-3.5" aria-hidden />
          Add
        </button>

        <button
          type="button"
          onClick={onReset}
          title="Close every day and remove all windows"
          className={cn(
            'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md border border-line bg-white px-3',
            'text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
          )}
        >
          <ArrowCounterClockwise className="size-3.5" aria-hidden />
          Reset
        </button>
      </div>

      {startOk && endOk && !inOrder ? (
        <p className="mt-1.5 text-[12px] font-medium text-red-700">The end time must be after the start time.</p>
      ) : pastLatest ? (
        <p className="mt-1.5 text-[12px] font-medium text-red-700">Slots must end by {LATEST_END}.</p>
      ) : (
        <p className="mt-1.5 text-[11px] text-ink-subtle">24-hour format · windows that touch or overlap are merged</p>
      )}

      {error && (
        <p role="alert" className="mt-1.5 border-t border-line-soft pt-1.5 text-[12px] font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
