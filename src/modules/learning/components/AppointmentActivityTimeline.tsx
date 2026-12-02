// Compact vertical timeline of booking lifecycle timestamps (booked, confirmed).

import { formatIsoDay, formatIsoTime } from '@/shared/lib/appointmentDate';
import { cn } from '@/shared/lib/utils';

type TimelineEntry = { label: string; at: string };

export function AppointmentActivityTimeline({
  createdAt,
  confirmedAt,
  className,
}: {
  createdAt?: string | null;
  confirmedAt?: string | null;
  className?: string;
}) {
  const entries: TimelineEntry[] = [];
  if (createdAt) entries.push({ label: 'Booked', at: createdAt });
  if (confirmedAt) entries.push({ label: 'Confirmed', at: confirmedAt });
  if (entries.length === 0) return null;

  return (
    <section className={cn('space-y-2', className)}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Activity</p>
      <ol className="relative space-y-2.5 border-l border-line pl-3.5">
        {entries.map((entry, index) => (
          <li key={entry.label} className="relative">
            <span
              aria-hidden
              className={cn(
                'absolute -left-[18.5px] top-1 size-2 rounded-full',
                index === entries.length - 1 ? 'bg-brand' : 'bg-ink-subtle',
              )}
            />
            <p className="truncate text-[11px] tabular-nums text-ink-muted">
              <span className="font-semibold text-ink-secondary">{entry.label}</span>{' '}
              {formatIsoDay(entry.at)} · {formatIsoTime(entry.at)}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
