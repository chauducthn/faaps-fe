// Presentational pieces of StudentAppointmentCard: date tile, consultation mode chip, and open-booking actions.

import type { SyntheticEvent } from 'react';
import { ChatCircle, LockSimple, MapPin, VideoCamera } from '@phosphor-icons/react';
import { RowActionMenu } from '../../management/components/RowActionMenu';
import type { StudentChangeLock } from '../../appointment/utils/changeWindow';
import { cn } from '@/shared/lib/utils';

/** Calendar-style tile ("DEC / 02 / Wed") so the list can be scanned by date at a glance. */
export function AppointmentDateTile({ iso, highlighted }: { iso: string; highlighted: boolean }) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  const day = String(date.getDate()).padStart(2, '0');
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  return (
    <div
      aria-hidden
      className={cn(
        'flex w-12 shrink-0 flex-col items-center justify-center rounded-md py-1.5 ring-1 ring-inset transition-colors',
        highlighted ? 'bg-brand text-white ring-brand' : 'bg-surface-page text-ink-primary ring-line',
      )}
    >
      <span className={cn('text-[9px] font-semibold tracking-[0.14em]', highlighted ? 'text-white/80' : 'text-brand')}>
        {month}
      </span>
      <span className="text-lg font-semibold leading-none tabular-nums">{day}</span>
      <span className={cn('mt-0.5 text-[10px]', highlighted ? 'text-white/80' : 'text-ink-subtle')}>{weekday}</span>
    </div>
  );
}

export function AppointmentModeChip({ mode }: { mode?: string | null }) {
  if (!mode) return null;
  const upper = mode.toUpperCase();
  const Icon = upper === 'MEET' ? VideoCamera : upper === 'OFFLINE' ? MapPin : ChatCircle;
  const label = upper === 'MEET' ? 'Meet' : upper === 'OFFLINE' ? 'In person' : 'Chat';
  return (
    <span
      className={cn(
        'inline-flex h-5 shrink-0 items-center gap-1 rounded-full bg-surface-page px-2',
        'text-[11px] font-medium text-ink-secondary ring-1 ring-inset ring-line',
      )}
    >
      <Icon className="size-3 text-ink-muted" aria-hidden />
      {label}
    </span>
  );
}

const LOCK_LABEL: Record<Exclude<StudentChangeLock, 'none'>, string> = {
  'starting-soon': 'Starts soon, changes locked',
  'in-session': 'In session, changes locked',
};

/**
 * Reschedule / Cancel behind one "more" menu, or the reason they are locked close to the start.
 * Cancel is only offered while the request is still pending: an accepted booking can only be rescheduled.
 */
export function AppointmentCardActions({
  lock,
  canCancel,
  onReschedule,
  onCancel,
}: {
  lock: StudentChangeLock;
  canCancel: boolean;
  onReschedule: () => void;
  onCancel: () => void;
}) {
  if (lock !== 'none') {
    return (
      <span
        title="Appointments can't be cancelled or rescheduled within 30 minutes of the start or during the session."
        className="ml-auto inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-ink-subtle"
      >
        <LockSimple className="size-3.5" aria-hidden />
        {LOCK_LABEL[lock]}
      </span>
    );
  }
  // React events bubble through the menu's portal to the card, whose own click opens the details: stop them here.
  const stop = (e: SyntheticEvent) => e.stopPropagation();
  return (
    <span className="ml-auto shrink-0" onClick={stop} onKeyDown={stop}>
      <RowActionMenu
        label="Appointment actions"
        actions={[
          { label: 'Reschedule', onSelect: onReschedule },
          ...(canCancel ? [{ label: 'Cancel appointment', onSelect: onCancel, danger: true }] : []),
        ]}
      />
    </span>
  );
}
