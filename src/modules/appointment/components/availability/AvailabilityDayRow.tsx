// One weekday row of the weekly availability editor.
//
// The row reads as a single line: the day, the published windows as chips, and a
// switch on the right. Adding a slot happens once in the panel above, not on every row.
// Days without any slot collapse to a slim placeholder so the list stays short.

import { Copy, Trash as Trash2 } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { AvailabilitySlot, IsoWeekday } from '../../types/appointment';
import { formatSlotRange, slotCountLabel, slotMinutes } from './availabilityUtils';
import type { WeekdayOption } from './availabilityUtils';

interface AvailabilityDayRowProps {
  day: WeekdayOption;
  isOn: boolean;
  slots: AvailabilitySlot[];
  /** Draws the hairline above the row (false for the first one). */
  divided: boolean;
  onToggle: (day: IsoWeekday) => void;
  onCopyToWeekdays: (day: IsoWeekday) => void;
  onRemoveSlot: (day: IsoWeekday, start: string) => void;
}

export function AvailabilityDayRow({
  day,
  isOn,
  slots,
  divided,
  onToggle,
  onCopyToWeekdays,
  onRemoveSlot,
}: AvailabilityDayRowProps) {
  const isWeekend = day.value >= 6;
  const totalMinutes = slots.reduce((sum, s) => sum + slotMinutes(s), 0);

  return (
    <div className={cn('px-3.5 py-2.5', divided && 'border-t border-line-soft')}>
      <div className="flex items-center gap-3">
        <div className="w-[9rem] shrink-0">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-primary">
            {day.full}
            {isWeekend && (
              <span
                className={cn(
                  'inline-flex items-center rounded-sm bg-surface-page px-1.5 py-0.5 text-[10px]',
                  'font-medium text-ink-muted ring-1 ring-inset ring-line',
                )}
              >
                Weekend
              </span>
            )}
          </p>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            {isOn
              ? slots.length === 0
                ? 'No slots yet'
                : `${slotCountLabel(slots.length)} · ${(totalMinutes / 60).toFixed(1)}h`
              : 'Closed'}
          </p>
        </div>

        <div className="min-w-0 flex-1">
          {slots.length > 0 ? (
            <ul className="flex flex-wrap items-center gap-1.5" aria-label={`${day.full} slots`}>
              {slots.map((s) => (
                <li
                  key={`${s.startTime}-${s.endTime}`}
                  className={cn(
                    'inline-flex h-7 items-center gap-1.5 rounded-sm bg-brand-soft px-2 text-[12px]',
                    'font-semibold tabular-nums text-brand-ink ring-1 ring-inset ring-brand/20',
                  )}
                >
                  <span className="font-medium text-brand-ink/70">{day.short}</span>
                  <span aria-hidden className="text-brand-ink/40">·</span>
                  {formatSlotRange(s)}
                  <button
                    type="button"
                    onClick={() => onRemoveSlot(day.value, s.startTime)}
                    aria-label={`Remove ${formatSlotRange(s)} on ${day.full}`}
                    className={cn(
                      '-mr-0.5 flex size-4 items-center justify-center rounded-sm text-brand-ink/70',
                      'transition-colors hover:bg-brand/10 hover:text-red-700',
                    )}
                  >
                    <Trash2 className="size-3" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] text-ink-subtle">
              {isOn ? 'Open, but students cannot book yet.' : 'Students cannot book this day.'}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {isOn && slots.length > 0 && (
            <button
              type="button"
              onClick={() => onCopyToWeekdays(day.value)}
              title={`Copy ${day.short} slots to Mon–Fri`}
              className={cn(
                'inline-flex size-7 items-center justify-center rounded-md text-ink-subtle',
                'transition-colors hover:bg-surface-hover hover:text-ink-primary',
              )}
            >
              <Copy className="size-3.5" aria-hidden />
              <span className="sr-only">Copy {day.full} slots to weekdays</span>
            </button>
          )}

          <button
            type="button"
            role="switch"
            aria-checked={isOn}
            aria-label={`${day.full} availability`}
            onClick={() => onToggle(day.value)}
            className={cn(
              'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
              isOn ? 'bg-brand' : 'bg-line',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'absolute size-4 rounded-full bg-white shadow transition-[left]',
                isOn ? 'left-[18px]' : 'left-[2px]',
              )}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
