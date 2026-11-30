// One weekday row of the weekly availability editor.
//
// The row reads as a single line: a switch, the day with its totals, and the bookable
// windows collapsed into a dropdown ("09:00 – 10:00 +1"). Opening the dropdown lists
// every window of the day, each with its own remove action.

import { useEffect, useRef, useState } from 'react';
import { CaretDown, Trash } from '@phosphor-icons/react';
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
  onRemoveSlot: (day: IsoWeekday, start: string) => void;
}

function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);
  return ref;
}

function SlotDropdown({
  day,
  slots,
  onRemoveSlot,
}: {
  day: WeekdayOption;
  slots: AvailabilitySlot[];
  onRemoveSlot: (day: IsoWeekday, start: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const close = useRef(() => setOpen(false)).current;
  const ref = useDismiss(open, close);
  const [first, ...rest] = slots;

  return (
    <div ref={ref} className="relative inline-block max-w-full text-left">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${day.full} windows: ${slots.map(formatSlotRange).join(', ')}`}
        className={cn(
          'inline-flex h-8 max-w-full items-center gap-1.5 rounded-md border border-line bg-white pl-2.5 pr-2',
          'text-[12px] font-semibold tabular-nums text-ink-secondary transition-colors',
          'hover:bg-surface-hover hover:text-ink-primary',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
          open && 'bg-surface-hover text-ink-primary',
        )}
      >
        <span className="truncate">{first ? formatSlotRange(first) : ''}</span>
        {rest.length > 0 && (
          <span className="rounded-sm bg-surface-sunken px-1 text-[11px] font-semibold text-ink-muted">
            +{rest.length}
          </span>
        )}
        <CaretDown className={cn('size-3 shrink-0 text-ink-subtle transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={`${day.full} windows`}
          className={cn(
            'absolute right-0 z-20 mt-1 w-max min-w-full rounded-md border border-line bg-white p-1',
            'shadow-[0_12px_32px_-12px_rgb(0_0_0/0.35)]',
          )}
        >
          {slots.map((s) => (
            <div
              key={`${s.startTime}-${s.endTime}`}
              role="menuitem"
              className="flex items-center justify-between gap-2 rounded-sm py-1 pl-2 pr-1 text-[12px] font-medium tabular-nums text-ink-secondary hover:bg-surface-hover"
            >
              <span>{formatSlotRange(s)}</span>
              <button
                type="button"
                onClick={() => {
                  onRemoveSlot(day.value, s.startTime);
                  if (slots.length === 1) setOpen(false);
                }}
                aria-label={`Remove ${formatSlotRange(s)} on ${day.full}`}
                className={cn(
                  'flex size-5 items-center justify-center rounded-sm text-ink-subtle',
                  'transition-colors hover:bg-red-700/10 hover:text-red-700',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                )}
              >
                <Trash className="size-3.5" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** 60 → "1h", 90 → "1.5h". */
function formatHours(minutes: number): string {
  return `${Number((minutes / 60).toFixed(1))}h`;
}

export function AvailabilityDayRow({
  day,
  isOn,
  slots,
  divided,
  onToggle,
  onRemoveSlot,
}: AvailabilityDayRowProps) {
  const totalMinutes = slots.reduce((sum, s) => sum + slotMinutes(s), 0);

  return (
    <div className={cn('px-3 py-2', divided && 'border-t border-line-soft')}>
      <div className="flex min-h-8 items-center gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={isOn}
          aria-label={`${day.full} availability`}
          onClick={() => onToggle(day.value)}
          className={cn(
            'relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
            isOn ? 'bg-brand' : 'bg-line',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'absolute size-3.5 rounded-full bg-white shadow transition-[left]',
              isOn ? 'left-[15px]' : 'left-[2px]',
            )}
          />
        </button>

        <div className={cn('flex min-w-0 flex-1 items-baseline gap-2', !isOn && 'opacity-60')}>
          <p className="w-[5.5rem] shrink-0 text-[12px] font-semibold text-ink-primary">{day.full}</p>
          <p className="truncate text-[11px] tabular-nums text-ink-muted">
            {isOn
              ? slots.length === 0
                ? 'No windows yet'
                : `${slotCountLabel(slots.length)} · ${formatHours(totalMinutes)}`
              : slots.length > 0
                ? 'Closed · times kept'
                : 'Closed'}
          </p>
        </div>

        {slots.length > 0 && (
          <div className={cn('shrink-0', !isOn && 'opacity-50')}>
            <SlotDropdown day={day} slots={slots} onRemoveSlot={onRemoveSlot} />
          </div>
        )}
      </div>
    </div>
  );
}
