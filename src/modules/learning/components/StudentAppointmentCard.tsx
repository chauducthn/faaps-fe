// Compact clickable appointment card for the student "My Appointments" list.

import type { KeyboardEvent } from 'react';
import { User as UserRound } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { formatIsoDay, formatIsoTime, slotDurationMinutes } from '../../../shared/lib/appointmentDate';
import { BookingStatusBadge } from '../../appointment/components/AppointmentBits';
import type { BookedAppointment } from '../../appointment/types/appointment';
import { studentChangeLock, studentMayCancel } from '../../appointment/utils/changeWindow';
import { AppointmentCardActions, AppointmentDateTile, AppointmentModeChip } from './StudentAppointmentCardParts';

export function StudentAppointmentCard({
  item,
  isOpen,
  isUpcomingTab,
  selected,
  selectable = false,
  checked = false,
  onToggleSelect,
  onViewDetails,
  onReschedule,
  onCancel,
}: {
  item: BookedAppointment;
  isOpen: boolean;
  isUpcomingTab: boolean;
  selected: boolean;
  selectable?: boolean;
  checked?: boolean;
  onToggleSelect?: (id: string) => void;
  onViewDetails: (appointment: BookedAppointment) => void;
  onReschedule: (appointment: BookedAppointment) => void;
  onCancel: (appointment: BookedAppointment) => void;
}) {
  // Selection lives on the checkbox only, so the card body always opens details (History has no select mode).
  const activate = () => onViewDetails(item);

  const handleCardKeyDown = (e: KeyboardEvent<HTMLLIElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activate();
    }
  };

  const highlighted = selected || (selectable && checked);
  const minutes = slotDurationMinutes(item.startTime, item.endTime);
  const showActions = isOpen && !selectable;

  return (
    <li
      role="button"
      tabIndex={0}
      aria-current={selected ? 'true' : undefined}
      onClick={activate}
      onKeyDown={handleCardKeyDown}
      className={cn(
        'group cursor-pointer rounded-lg border p-2.5 transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
        highlighted
          ? 'border-brand/60 bg-brand-soft/20 ring-1 ring-inset ring-brand/25'
          : isUpcomingTab
            ? 'border-line bg-white hover:border-brand/40 hover:bg-surface-hover/40'
            : 'border-line-soft bg-surface-page/60 hover:border-line hover:bg-surface-hover/50',
      )}
    >
      <div className="flex gap-3">
        {selectable && (
          <input
            type="checkbox"
            checked={checked}
            aria-label={`Select appointment with ${item.advisorName}`}
            onChange={() => onToggleSelect?.(item.id)}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            className="mt-1 size-3.5 shrink-0 cursor-pointer rounded-sm border-line accent-brand"
          />
        )}
        <AppointmentDateTile iso={item.startTime} highlighted={highlighted} />

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <p className="flex min-w-0 items-baseline gap-1.5 tabular-nums">
              <span className="truncate text-sm font-semibold tracking-tight text-ink-primary">
                {/* The date tile is decorative; keep the full date for assistive tech. */}
                <span className="sr-only">{formatIsoDay(item.startTime)}, </span>
                {formatIsoTime(item.startTime)} – {formatIsoTime(item.endTime)}
              </span>
              {minutes ? <span className="shrink-0 text-[11px] text-ink-subtle">{minutes}m</span> : null}
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
              <AppointmentModeChip mode={item.consultationMode} />
              <BookingStatusBadge status={item.status} startTime={item.startTime} endTime={item.endTime} />
            </div>
          </div>

          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex min-w-0 items-center gap-1 text-xs font-medium text-ink-secondary">
              <UserRound className="size-3 shrink-0 text-ink-subtle" aria-hidden />
              <span className="truncate">{item.advisorName}</span>
            </span>
          </div>

          {(item.reason || showActions) && (
            <div className="flex min-w-0 items-center gap-2">
              {item.reason && (
                <p
                  title={item.reason}
                  className="min-w-0 flex-1 truncate border-l-2 border-line pl-2 text-[11px] leading-snug text-ink-muted"
                >
                  {item.reason}
                </p>
              )}
              {showActions && (
                <AppointmentCardActions
                  lock={studentChangeLock(item.startTime, Date.now())}
                  canCancel={studentMayCancel(item.status)}
                  onReschedule={() => onReschedule(item)}
                  onCancel={() => onCancel(item)}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
