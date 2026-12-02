// Smooth native horizontal date slider matching TimeSlotPicker scroll ergonomics.

import { useEffect, useRef } from 'react';
import { CaretLeft as ChevronLeft, CaretRight as ChevronRight } from '@phosphor-icons/react';
import { formatColumnDay, isToday, toDateKey } from '../../../../shared/lib/appointmentDate';
import { cn } from '@/shared/lib/utils';
import { WEEKDAY_SHORT } from './dateSelectorUtils';

interface DateSelectorWeekStripProps {
  days: Date[];
  value: string;
  todayKey: string;
  maxKey: string;
  counts: Record<string, number | null>;
  loadingFlags: boolean[];
  onVisibleRangeChange?: (startIndex: number) => void;
  onSelect: (key: string) => void;
}

export function DateSelectorWeekStrip({
  days,
  value,
  todayKey,
  maxKey,
  counts,
  loadingFlags,
  onVisibleRangeChange,
  onSelect,
}: DateSelectorWeekStripProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const slideBy = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    if (maxScroll <= 0) return;
    const step = Math.max(160, Math.round((track.clientWidth + 6) / 2));
    track.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track || !onVisibleRangeChange || days.length === 0) return;
    const cellWidth = (track.clientWidth + 6) / 7;
    if (cellWidth <= 0) return;
    const idx = Math.max(0, Math.min(days.length - 1, Math.floor(track.scrollLeft / cellWidth)));
    onVisibleRangeChange(idx);
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const activeBtn = track.querySelector<HTMLButtonElement>(`[data-date-key="${value}"]`);
    if (!activeBtn) return;
    const left = activeBtn.offsetLeft;
    const right = left + activeBtn.offsetWidth;
    if (left < track.scrollLeft || right > track.scrollLeft + track.clientWidth) {
      track.scrollTo({ left: Math.max(0, left - 24), behavior: 'smooth' });
    }
  }, [value]);

  return (
    <div className="mt-3 flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => slideBy(-1)}
        aria-label="Scroll dates left"
        className="flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-white text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary"
      >
        <ChevronLeft className="size-4" aria-hidden />
      </button>

      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="relative flex min-w-0 flex-1 snap-x snap-mandatory gap-1.5 overflow-x-auto scroll-smooth py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {days.map((day, i) => {
          const key = toDateKey(day);
          const active = key === value;
          const disabled = key < todayKey || key > maxKey;
          const count = counts[key];
          const loading = loadingFlags[i];
          const weekend = day.getDay() === 0 || day.getDay() === 6;
          return (
            <button
              key={key}
              type="button"
              data-date-key={key}
              disabled={disabled}
              onClick={() => onSelect(key)}
              aria-pressed={active}
              title={
                count == null
                  ? formatColumnDay(day)
                  : `${formatColumnDay(day)} – ${count === 0 ? 'fully booked' : `${count} free slots`}`
              }
              className={cn(
                'flex w-[calc((100%-36px)/7)] shrink-0 snap-start flex-col items-center rounded-md border px-0.5 py-2 transition-colors',
                active
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-ink-muted hover:border-brand/40 hover:bg-brand-soft/40',
                disabled && 'cursor-not-allowed opacity-35 hover:border-line hover:bg-white',
                !active && isToday(day) && 'border-brand/50 ring-1 ring-brand/20',
              )}
            >
              <span
                className={cn(
                  'text-[10px] font-semibold uppercase',
                  active ? 'text-white/85' : weekend ? 'text-brand-ink' : 'text-ink-subtle',
                )}
              >
                {WEEKDAY_SHORT[day.getDay()]}
              </span>
              <span
                className={cn(
                  'mt-0.5 text-base font-semibold leading-none',
                  active ? 'text-white' : 'text-ink-primary',
                )}
              >
                {day.getDate()}
              </span>
              <span
                className={cn(
                  'mt-1.5 flex h-3.5 items-center text-[9px] font-semibold leading-none',
                  active ? 'text-white/90' : isToday(day) ? 'text-brand-ink' : 'text-ink-subtle',
                )}
              >
                {disabled ? (
                  '—'
                ) : isToday(day) && (count == null || count === 0) && !active ? (
                  'Today'
                ) : loading || count == null ? (
                  <span className="inline-block size-1 animate-pulse rounded-full bg-line" />
                ) : count === 0 ? (
                  <span className={cn(active ? 'text-white/70' : 'text-ink-subtle')}>Full</span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <span
                      className={cn(
                        'inline-block size-1.5 rounded-full',
                        count <= 2 ? 'bg-amber-400' : 'bg-emerald-500',
                        active && 'bg-white',
                      )}
                    />
                    {count}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => slideBy(1)}
        aria-label="Scroll dates right"
        className="flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-white text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary"
      >
        <ChevronRight className="size-4" aria-hidden />
      </button>
    </div>
  );
}
