// Compact clickable appointment card for the student "My Appointments" list.

import {
  CalendarBlank,
  ChatCircle,
  MapPin,
  User as UserRound,
  VideoCamera,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { formatIsoDay, formatIsoTime } from '../../../shared/lib/appointmentDate';
import { BookingStatusBadge } from '../../appointment/components/AppointmentBits';
import type { BookedAppointment } from '../../appointment/types/appointment';

function ModeChip({ mode }: { mode?: string | null }) {
  if (!mode) return null;
  const upper = mode.toUpperCase();
  const Icon = upper === 'MEET' ? VideoCamera : upper === 'OFFLINE' ? MapPin : ChatCircle;
  const label = upper === 'MEET' ? 'Meet' : upper === 'OFFLINE' ? 'In person' : 'Chat';
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-sm bg-surface-page px-1.5 py-0.5',
        'text-[11px] font-medium text-ink-secondary ring-1 ring-inset ring-line',
      )}
    >
      <Icon className="size-3 text-ink-muted" aria-hidden />
      {label}
    </span>
  );
}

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
  const activate = () => {
    if (selectable && onToggleSelect) {
      onToggleSelect(item.id);
      return;
    }
    onViewDetails(item);
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLLIElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activate();
    }
  };

  const highlighted = selectable ? checked : selected;

  return (
    <li
      role="button"
      tabIndex={0}
      aria-current={!selectable && selected ? 'true' : undefined}
      aria-pressed={selectable ? checked : undefined}
      onClick={activate}
      onKeyDown={handleCardKeyDown}
      className={cn(
        'cursor-pointer rounded-lg border px-2.5 py-2 transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
        highlighted
          ? 'border-brand bg-brand-soft/20 ring-1 ring-inset ring-brand/25'
          : isUpcomingTab
            ? 'border-line bg-white hover:border-brand/40 hover:bg-surface-hover/40'
            : 'border-line-soft bg-surface-page/60 hover:border-line hover:bg-surface-hover/50',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {selectable && (
            <input
              type="checkbox"
              checked={checked}
              aria-label={`Select appointment with ${item.advisorName}`}
              onChange={() => onToggleSelect?.(item.id)}
              onClick={(e) => e.stopPropagation()}
              className="size-3.5 shrink-0 cursor-pointer rounded-sm border-line accent-brand"
            />
          )}
          <p className="flex min-w-0 items-center gap-1.5 text-xs font-semibold tracking-tight tabular-nums text-ink-primary">
            <CalendarBlank className="size-3.5 shrink-0 text-brand" aria-hidden />
            <span className="truncate">
              {formatIsoDay(item.startTime)} · {formatIsoTime(item.startTime)} – {formatIsoTime(item.endTime)}
            </span>
          </p>
        </div>
        <div className="shrink-0">
          <BookingStatusBadge status={item.status} startTime={item.startTime} endTime={item.endTime} />
        </div>
      </div>

      <div className="mt-1 flex items-center justify-between gap-2">
        <span className="inline-flex min-w-0 items-center gap-1 text-xs font-medium text-ink-secondary">
          <UserRound className="size-3 shrink-0 text-ink-subtle" aria-hidden />
          <span className="truncate">{item.advisorName}</span>
        </span>
        <ModeChip mode={item.consultationMode} />
      </div>

      {item.reason && (
        <p title={item.reason} className="mt-1 truncate text-[11px] leading-snug text-ink-muted">
          {item.reason}
        </p>
      )}

      {isOpen && !selectable && (
        <div className="mt-2 flex items-center justify-end gap-1 border-t border-line-soft pt-1.5">
          <button
            type="button"
            className={cn(
              'inline-flex h-6 items-center rounded-md border border-line bg-white px-2 text-[11px]',
              'font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary',
            )}
            onClick={(e) => {
              e.stopPropagation();
              onReschedule(item);
            }}
            onKeyDown={(e) => e.stopPropagation()}
          >
            Reschedule
          </button>
          <button
            type="button"
            className={cn(
              'inline-flex h-6 items-center rounded-md px-2 text-[11px] font-medium',
              'text-red-600 transition-colors hover:bg-red-50',
            )}
            onClick={(e) => {
              e.stopPropagation();
              onCancel(item);
            }}
            onKeyDown={(e) => e.stopPropagation()}
          >
            Cancel
          </button>
        </div>
      )}
    </li>
  );
}
