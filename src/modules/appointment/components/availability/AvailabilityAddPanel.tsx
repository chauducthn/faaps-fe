// Add-slot panel of the weekly availability editor.
//
// Instead of a control row on every weekday, the advisor picks the weekdays they want
// to open, chooses a start time and an end time, then presses "Add". The panel
// sits above the list of published slots so the flow reads top to bottom.

import { Clock as Clock3, Plus } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import {
  LATEST_END,
  WEEKDAYS,
  isValidTime,
  normalizeTime,
  toMinutes,
} from './availabilityUtils';

const INPUT_CLASS =
  'h-9 w-full rounded-md border border-line bg-white px-2.5 text-[13px] font-medium text-ink-primary ' +
  'outline-none transition-colors hover:border-ink-subtle/50 focus:border-brand focus:ring-2 focus:ring-brand/15';

const CHIP_CLASS =
  'inline-flex h-8 shrink-0 items-center justify-center rounded-md border px-2.5 text-[12px] font-medium transition-colors ' +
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
  isAdding,
  error,
}: AvailabilityAddPanelProps) {
  const startOk = isValidTime(start);
  const endOk = isValidTime(end);
  const inOrder = startOk && endOk && toMinutes(end) > toMinutes(start);
  const canAdd = selectedDays.length > 0 && !isAdding && inOrder;

  return (
    <div className="rounded-lg border border-line bg-white">
      <div className="flex items-center gap-2 border-b border-line-soft px-3.5 py-2.5">
        <span
          className="flex size-6 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20"
        >
          <Plus className="size-3.5" aria-hidden />
        </span>
        <p className="text-[13px] font-semibold text-ink-primary">Add a slot</p>
      </div>

      <div className="px-3.5 py-3">
        <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Weekdays">
          {WEEKDAYS.map((day) => {
            const active = selectedDays.includes(day.value);
            return (
              <button
                key={day.value}
                type="button"
                aria-pressed={active}
                onClick={() => onToggleDay(day.value)}
                className={cn(
                  CHIP_CLASS,
                  'w-full',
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

        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="min-w-[6.5rem] flex-1">
            <span className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
              <Clock3 className="size-3.5 text-ink-subtle" aria-hidden />
              Start
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={start}
              onChange={(e) => onStartChange(e.target.value)}
              onBlur={() => onStartChange(normalizeTime(start))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onStartChange(normalizeTime(start));
                }
              }}
              placeholder="HH:MM"
              aria-label="Start time"
              className={INPUT_CLASS}
            />
          </label>

          <label className="min-w-[6.5rem] flex-1">
            <span className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
              <Clock3 className="size-3.5 text-ink-subtle" aria-hidden />
              End
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={end}
              onChange={(e) => onEndChange(e.target.value)}
              onBlur={() => onEndChange(normalizeTime(end))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onEndChange(normalizeTime(end));
                }
              }}
              placeholder="HH:MM"
              aria-label="End time"
              className={INPUT_CLASS}
            />
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAdd}
              disabled={!canAdd}
              className={cn(
                'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-brand px-3.5 text-[13px]',
                'font-semibold text-white transition-colors hover:bg-brand-hover',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                'disabled:cursor-not-allowed disabled:opacity-45',
              )}
            >
              <Plus className="size-4" aria-hidden />
              Add
            </button>
          </div>
        </div>

        {startOk && endOk && !inOrder ? (
          <p className="mt-2 text-[12px] font-medium text-red-700">
            The end time must be after the start time.
          </p>
        ) : endOk && toMinutes(end) > toMinutes(LATEST_END) ? (
          <p className="mt-2 text-[12px] font-medium text-red-700">
            Slots must end by {LATEST_END}.
          </p>
        ) : null}
      </div>

      {error && (
        <p role="alert" className="border-t border-line-soft px-3.5 py-2.5 text-[13px] font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
