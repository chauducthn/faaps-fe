// Single header for the session workspace: advisor identity, status, and every scheduling fact as chips.

import type { ReactNode } from 'react';
import { CalendarBlank, Clock } from '@phosphor-icons/react';
import { formatIsoDay, formatIsoTime, slotDurationMinutes } from '@/shared/lib/appointmentDate';
import { cn } from '@/shared/lib/utils';
import { studentPaneHeaderClass } from '@/shared/components/learning/studentStyles';
import { BookingStatusBadge } from '../../appointment/components/AppointmentBits';
import type { BookedAppointment } from '../../appointment/types/appointment';
import { getConsultationFormat } from './AppointmentDetailBlocks';

function advisorInitials(name?: string | null): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? '' : '';
  return (first + last).toUpperCase();
}

/** One item of the header meta line: subtle icon + text, no box, so the line reads as a single sentence. */
function MetaItem({ icon, children, strong = false }: { icon: ReactNode; children: ReactNode; strong?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap tabular-nums [&_svg]:size-3.5 [&_svg]:text-ink-subtle',
        strong ? 'font-semibold text-ink-primary' : 'text-ink-muted',
      )}
    >
      {icon}
      {children}
    </span>
  );
}

function MetaDot() {
  return <span aria-hidden className="size-0.5 shrink-0 rounded-full bg-ink-subtle/70" />;
}

export function AppointmentSessionHeader({
  item,
  headerRight,
}: {
  item: BookedAppointment;
  headerRight?: ReactNode;
}) {
  const minutes = slotDurationMinutes(item.startTime, item.endTime);
  const format = getConsultationFormat(item.consultationMode);

  return (
    <div className={cn(studentPaneHeaderClass, 'flex-wrap gap-3')}>
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
            'bg-brand-soft text-brand ring-1 ring-inset ring-brand/20',
          )}
        >
          {advisorInitials(item.advisorName)}
        </span>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-sm font-semibold tracking-tight text-ink-primary">
              {item.advisorName || 'Appointment details'}
            </h2>
            <BookingStatusBadge status={item.status} startTime={item.startTime} endTime={item.endTime} />
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <MetaItem icon={<CalendarBlank aria-hidden />}>{formatIsoDay(item.startTime)}</MetaItem>
            <MetaDot />
            <MetaItem icon={<Clock aria-hidden />} strong>
              {formatIsoTime(item.startTime)} – {formatIsoTime(item.endTime)}
              {minutes ? <span className="font-normal text-ink-subtle">({minutes}m)</span> : null}
            </MetaItem>
            <MetaDot />
            <MetaItem icon={<format.Icon aria-hidden />}>{format.label}</MetaItem>
          </div>
        </div>
      </div>
      {headerRight}
    </div>
  );
}
