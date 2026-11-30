// Header of the booking form: the chosen advisor, date and time slot at a glance.

import type { ReactNode } from 'react';
import { CalendarBlank as CalendarDays, Clock, User as UserRound } from '@phosphor-icons/react';
import { studentEyebrowClass, studentTagClass } from '@/shared/components/learning/studentStyles';

interface BookingSummaryHeaderProps {
  advisorName: string | null;
  dateLabel: string;
  timeLabel: string;
}

function SummaryCell({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-line bg-surface-page px-2.5 py-1.5">
      {icon}
      <div className="min-w-0 leading-tight">
        <p className={studentEyebrowClass}>{label}</p>
        <p className="truncate text-xs font-semibold text-ink-primary">{value}</p>
      </div>
    </div>
  );
}

export function BookingSummaryHeader({ advisorName, dateLabel, timeLabel }: BookingSummaryHeaderProps) {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Booking details</h2>
        {advisorName && (
          <span className={studentTagClass}>
            <UserRound className="size-3" aria-hidden /> {advisorName}
          </span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <SummaryCell icon={<CalendarDays className="size-4 shrink-0 text-ink-muted" />} label="Date" value={dateLabel} />
        <SummaryCell icon={<Clock className="size-4 shrink-0 text-ink-muted" />} label="Time" value={timeLabel} />
      </div>
    </>
  );
}
