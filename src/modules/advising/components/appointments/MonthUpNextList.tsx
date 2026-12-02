// "Up next" strip under the advisor month calendar: the nearest open sessions of the visible month.

import { ChatCircle, MapPin, VideoCamera } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { formatIsoDay, formatIsoTime } from '../../../../shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';

const UP_NEXT_LIMIT = 3;
const OPEN_STATUSES = new Set<string>(['PENDING', 'ACCEPTED']);

/** Picks the next open sessions (not yet ended) across the month, soonest first, capped to a small list. */
export function pickUpNext(
  byDay: Map<string, AdvisorAppointment[]>,
  nowMs: number,
  limit = UP_NEXT_LIMIT,
): AdvisorAppointment[] {
  const open: AdvisorAppointment[] = [];
  for (const items of byDay.values()) {
    for (const item of items) {
      const endMs = new Date(item.endTime).getTime();
      if (OPEN_STATUSES.has(String(item.status)) && !Number.isNaN(endMs) && endMs >= nowMs) open.push(item);
    }
  }
  return open.sort((a, b) => a.startTime.localeCompare(b.startTime)).slice(0, limit);
}

function ModeIcon({ mode }: { mode?: string | null }) {
  const Icon = mode === 'MEET' ? VideoCamera : mode === 'OFFLINE' ? MapPin : ChatCircle;
  return <Icon className="size-3.5 shrink-0 text-ink-subtle" aria-hidden />;
}

export function MonthUpNextList({
  items,
  isLoading,
  onSelect,
}: {
  items: AdvisorAppointment[];
  isLoading: boolean;
  onSelect: (appointment: AdvisorAppointment) => void;
}) {
  return (
    <section aria-label="Up next" className="mt-4 border-t border-line-soft pt-3">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Up next</p>
      {isLoading ? (
        <div className="h-10 animate-pulse rounded-md bg-line-soft" />
      ) : items.length === 0 ? (
        <p className="rounded-md border border-dashed border-line px-3 py-2.5 text-xs text-ink-muted">
          No upcoming sessions left this month.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((item) => {
            const pending = item.status === 'PENDING';
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-md border border-line bg-white px-3 py-2 text-left transition-colors',
                    'hover:border-brand/40 hover:bg-brand-soft/30',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn('h-8 w-1 shrink-0 rounded-full', pending ? 'bg-amber-400' : 'bg-emerald-500')}
                  />
                  <span className="w-24 shrink-0 tabular-nums">
                    <span className="block text-xs font-semibold text-ink-primary">{formatIsoTime(item.startTime)}</span>
                    <span className="block text-[11px] text-ink-subtle">{formatIsoDay(item.startTime)}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-ink-primary">{item.studentName}</span>
                    <span className="block truncate text-[11px] text-ink-muted">{item.reason || 'No agenda'}</span>
                  </span>
                  <ModeIcon mode={item.consultationMode} />
                  <span
                    className={cn(
                      'shrink-0 text-[10px] font-semibold uppercase tracking-wide',
                      pending ? 'text-amber-500' : 'text-emerald-500',
                    )}
                  >
                    {pending ? 'Pending' : 'Scheduled'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
