// Compact, scannable appointment request card used inside WeeklyCalendarDaySection.
// Follows UI_RULES.md: neutral token surfaces, 1px border-line, semantic status accent bar, Phosphor icons.

import { CaretRight, ChatCircle, Check, MapPin, VideoCamera } from '@phosphor-icons/react';
import { formatIsoTime } from '../../../shared/lib/appointmentDate';
import { cn } from '@/shared/lib/utils';
import type { AdvisorAppointment, BookingStatus } from '../types/appointment';
import { BookingStatusBadge } from './AppointmentBits';

const ADVISOR_DELETABLE_STATUSES = new Set<BookingStatus>([
  'COMPLETED',
  'REJECTED',
  'NO_SHOW',
  'CANCELLED',
  'EXPIRED',
]);

export function isAdvisorDeletableStatus(status: BookingStatus): boolean {
  return ADVISOR_DELETABLE_STATUSES.has(status);
}

const STATUS_ACCENT: Record<BookingStatus, string> = {
  PENDING: 'bg-amber-400',
  AWAITING_REPORT: 'bg-amber-400',
  ACCEPTED: 'bg-brand',
  REJECTED: 'bg-red-500',
  NO_SHOW: 'bg-red-500',
  EXPIRED: 'bg-ink-subtle/40',
  CANCELLED: 'bg-ink-subtle/40',
  COMPLETED: 'bg-emerald-500',
};

const MODE_META: Record<'CHAT' | 'MEET' | 'OFFLINE', { label: string; Icon: typeof ChatCircle }> = {
  CHAT: { label: 'Chat', Icon: ChatCircle },
  MEET: { label: 'Meet', Icon: VideoCamera },
  OFFLINE: { label: 'In person', Icon: MapPin },
};

interface AppointmentRequestCardProps {
  appointment: AdvisorAppointment;
  onSelect: (appointment: AdvisorAppointment) => void;
  selectionMode?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
}

export function AppointmentRequestCard({
  appointment,
  onSelect,
  selectionMode = false,
  selected = false,
  onToggleSelect,
}: AppointmentRequestCardProps) {
  const modeMeta = appointment.consultationMode ? MODE_META[appointment.consultationMode] : null;
  const ModeIcon = modeMeta?.Icon;
  const deletable = isAdvisorDeletableStatus(appointment.status);
  const disabledInSelection = selectionMode && !deletable;

  const handleClick = () => {
    if (selectionMode) {
      if (deletable) onToggleSelect?.(appointment.id);
      return;
    }
    onSelect(appointment);
  };

  return (
    <button
      type="button"
      disabled={disabledInSelection}
      aria-pressed={selectionMode && deletable ? selected : undefined}
      title={disabledInSelection ? 'Only closed requests (completed, rejected, no-show, cancelled, expired) can be deleted' : undefined}
      onClick={handleClick}
      className={cn(
        'group flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left shadow-2xs transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
        selected
          ? 'border-brand/60 bg-brand-soft/20'
          : 'border-line bg-white hover:border-brand/40 hover:bg-surface-hover',
        disabledInSelection && 'cursor-not-allowed opacity-50 hover:border-line hover:bg-white',
      )}
    >
      {selectionMode ? (
        <span
          aria-hidden
          className={cn(
            'flex size-4 shrink-0 items-center justify-center rounded-sm border transition-colors',
            selected
              ? 'border-brand bg-brand text-white'
              : deletable
                ? 'border-line bg-white group-hover:border-brand/60'
                : 'border-line bg-surface-page',
          )}
        >
          {selected ? <Check className="size-3" weight="bold" /> : null}
        </span>
      ) : null}

      <span aria-hidden className={cn('w-[3px] shrink-0 self-stretch rounded-full', STATUS_ACCENT[appointment.status])} />

      <div className="flex w-[50px] shrink-0 flex-col border-r border-line-soft pr-3 tabular-nums">
        <span className="text-[13px] font-semibold leading-tight text-ink-primary">
          {formatIsoTime(appointment.startTime)}
        </span>
        {appointment.endTime ? (
          <span className="mt-0.5 text-[11px] leading-tight text-ink-subtle">
            {formatIsoTime(appointment.endTime)}
          </span>
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[13px] font-semibold tracking-tight text-ink-primary transition-colors group-hover:text-brand-ink">
            {appointment.studentName || '—'}
          </span>
          {appointment.studentCode ? (
            <span
              className={cn(
                'hidden shrink-0 rounded-sm bg-surface-page px-1.5 py-0.5 font-mono text-[10px]',
                'font-medium text-ink-secondary ring-1 ring-inset ring-line sm:inline-flex',
              )}
            >
              {appointment.studentCode}
            </span>
          ) : null}
        </div>
        {appointment.reason ? (
          <p className="mt-0.5 truncate text-xs text-ink-muted" title={appointment.reason}>
            {appointment.reason}
          </p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {modeMeta && ModeIcon ? (
          <span
            className={cn(
              'hidden h-6 w-[88px] items-center justify-center gap-1 rounded-sm bg-surface-page px-2 text-[11px]',
              'font-medium leading-none text-ink-secondary ring-1 ring-inset ring-line sm:inline-flex',
            )}
          >
            <ModeIcon className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
            {modeMeta.label}
          </span>
        ) : null}
        <BookingStatusBadge
          status={appointment.status}
          startTime={appointment.startTime}
          endTime={appointment.endTime}
          className="h-6 w-[112px] justify-center py-0 leading-none"
        />
        <CaretRight className="size-4 shrink-0 text-ink-subtle transition-colors group-hover:text-ink-primary" aria-hidden />
      </div>
    </button>
  );
}
