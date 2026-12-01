// Compact shift row and day-section renderer for WeeklyCalendar.
// Designed to stay scannable even when an advisor has 50+ shifts in a single day.

import { CaretDown, CaretUp } from '@phosphor-icons/react';
import { isToday } from '../../../shared/lib/appointmentDate';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import { AppointmentRequestCard } from './AppointmentRequestCard';
import type { AdvisorAppointment } from '../types/appointment';
import { cn } from '@/shared/lib/utils';

export type DayPeriod = 'ALL' | 'MORNING' | 'AFTERNOON' | 'EVENING';

const PERIODS: { key: Exclude<DayPeriod, 'ALL'>; label: string; match: (hour: number) => boolean }[] = [
  { key: 'MORNING', label: 'Morning · < 12:00', match: (h) => h < 12 },
  { key: 'AFTERNOON', label: 'Afternoon · 12:00 – 17:00', match: (h) => h >= 12 && h < 17 },
  { key: 'EVENING', label: 'Evening · 17:00+', match: (h) => h >= 17 },
];

export function getPeriod(iso: string): Exclude<DayPeriod, 'ALL'> {
  const hour = new Date(iso).getHours();
  if (hour < 12) return 'MORNING';
  if (hour < 17) return 'AFTERNOON';
  return 'EVENING';
}

interface DaySectionProps {
  day: Date;
  items: AdvisorAppointment[];
  focused: boolean;
  expanded: boolean;
  singleColumn?: boolean;
  selectionMode?: boolean;
  selectedIds?: Set<string>;
  onToggleSelect?: (id: string) => void;
  onToggleExpand: () => void;
  onFocusDay: () => void;
  onSelect: (appointment: AdvisorAppointment) => void;
}

const PREVIEW_LIMIT = 8;

export function WeeklyCalendarDaySection({
  day, items, focused, expanded, singleColumn = false,
  selectionMode = false, selectedIds, onToggleSelect,
  onToggleExpand, onFocusDay, onSelect,
}: DaySectionProps) {
  const gridClass = singleColumn ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-1 gap-2 2xl:grid-cols-2';
  const today = isToday(day);
  const pendingCount = items.filter((i) => i.status === 'PENDING' || i.status === 'AWAITING_REPORT').length;
  const showAll = focused || expanded || items.length <= PREVIEW_LIMIT;
  const visible = showAll ? items : items.slice(0, PREVIEW_LIMIT);
  const hiddenCount = items.length - visible.length;
  const groupByPeriod = showAll && items.length > 6;

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-white">
      <header
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-3.5 py-2.5',
          today ? 'bg-brand-soft/50' : 'bg-surface-page/60',
        )}
      >
        <div className="flex items-center gap-2">
          <span className={cn('text-[13px] font-semibold tracking-tight', today ? 'text-brand-ink' : 'text-ink-primary')}>
            {day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
          {today ? (
            <span className="rounded-sm bg-brand px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
              Today
            </span>
          ) : null}
          <span className="rounded-sm border border-line bg-white px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-ink-secondary">
            {items.length} {items.length === 1 ? 'shift' : 'shifts'}
          </span>
          {pendingCount > 0 ? (
            <StatusPill tone="warning" className="tabular-nums">
              {pendingCount} pending
            </StatusPill>
          ) : null}
        </div>

        {!focused && items.length > PREVIEW_LIMIT ? (
          <button
            type="button"
            onClick={onFocusDay}
            className="text-xs font-semibold text-brand transition-colors hover:text-brand-hover"
          >
            Focus day
          </button>
        ) : null}
      </header>

      <div className="bg-surface-sunken p-2.5">
        {groupByPeriod ? (
          <div className="space-y-3">
            {PERIODS.map((period) => {
              const bucket = visible.filter((item) => period.match(new Date(item.startTime).getHours()));
              if (bucket.length === 0) return null;
              return (
                <div key={period.key}>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                    {period.label} ({bucket.length})
                  </p>
                  <div className={gridClass}>
                    {bucket.map((appointment) => (
                      <AppointmentRequestCard
                        key={appointment.id}
                        appointment={appointment}
                        selectionMode={selectionMode}
                        selected={selectedIds?.has(appointment.id) ?? false}
                        onToggleSelect={onToggleSelect}
                        onSelect={onSelect}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className={gridClass}>
            {visible.map((appointment) => (
              <AppointmentRequestCard
                key={appointment.id}
                appointment={appointment}
                selectionMode={selectionMode}
                selected={selectedIds?.has(appointment.id) ?? false}
                onToggleSelect={onToggleSelect}
                onSelect={onSelect}
              />
            ))}
          </div>
        )}

        {!focused && items.length > PREVIEW_LIMIT ? (
          <button
            type="button"
            onClick={onToggleExpand}
            className={
              'mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-dashed ' +
              'border-line bg-surface-page/50 text-xs font-semibold text-ink-secondary transition-colors ' +
              'hover:bg-surface-hover hover:text-ink-primary'
            }
          >
            {expanded ? (
              <>
                <CaretUp className="size-3.5" aria-hidden /> Collapse shifts
              </>
            ) : (
              <>
                <CaretDown className="size-3.5" aria-hidden /> Show {hiddenCount} more shifts
              </>
            )}
          </button>
        ) : null}
      </div>
    </section>
  );
}
