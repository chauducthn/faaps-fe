// Header summary cards of the booking form: 3 separate cards (Advisor, Date, Time)
// with a dashed highlight on Time when no slot has been selected yet.

import type { ReactNode } from 'react';
import { CalendarBlank as CalendarDays, Clock, User as UserRound } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';

interface BookingSummaryHeaderProps {
  advisorName: string | null;
  advisorMeta?: string | null;
  advisorSlot?: ReactNode;
  dateLabel: string;
  timeLabel: string;
}

function SummaryCard({
  icon,
  label,
  badge,
  value,
  dashed = false,
  highlightValue = false,
}: {
  icon: ReactNode;
  label: string;
  badge?: string | null;
  value: string;
  dashed?: boolean;
  highlightValue?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex h-full min-w-0 items-center gap-3 rounded-lg border bg-surface-page px-3.5 py-2.5',
        dashed ? 'border-dashed border-brand/45' : 'border-line',
      )}
    >
      <span className="shrink-0 text-brand [&_svg]:size-4">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex h-4 items-center justify-between gap-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] leading-none text-ink-subtle">{label}</p>
          {badge && (
            <span
              title={badge}
              className="max-w-[100px] truncate rounded-sm bg-brand-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-brand-ink ring-1 ring-inset ring-brand/20"
            >
              {badge}
            </span>
          )}
        </div>
        <p
          className={cn(
            'mt-1 truncate text-[13px] font-semibold leading-tight tabular-nums',
            highlightValue ? 'text-brand-ink' : 'text-ink-primary',
          )}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

export function BookingSummaryHeader({
  advisorName,
  advisorMeta,
  advisorSlot,
  dateLabel,
  timeLabel,
}: BookingSummaryHeaderProps) {
  const timePicked = timeLabel !== 'Not selected';

  return (
    <div className="grid shrink-0 grid-cols-1 gap-2.5 sm:grid-cols-3">
      {advisorSlot ?? (
        <SummaryCard
          icon={<UserRound aria-hidden />}
          label="Advisor"
          badge={advisorMeta}
          value={advisorName ?? 'Assigned advisor'}
        />
      )}
      <SummaryCard
        icon={<CalendarDays aria-hidden />}
        label="Date"
        value={dateLabel}
      />
      <SummaryCard
        icon={<Clock aria-hidden />}
        label="Time"
        value={timePicked ? timeLabel : 'Select a slot above'}
        dashed={!timePicked}
        highlightValue={!timePicked}
      />
    </div>
  );
}
