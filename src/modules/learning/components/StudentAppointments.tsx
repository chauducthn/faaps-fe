// Student / Appointments: my appointments (Upcoming & History tabs) with restyled cards, cancel and reschedule dialogs.

import { useState } from 'react';
import {
  ArrowUpRight,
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
import { CancelAppointmentModal, RescheduleAppointmentModal } from './StudentAppointmentModals';
import {
  studentPaneClass,
  studentPaneHeaderClass,
  studentPaneScrollClass,
  studentSegmentClass,
  studentSegmentListClass,
} from '@/shared/components/learning/studentStyles';

const isOpen = (item: BookedAppointment) => item.status === 'PENDING' || item.status === 'ACCEPTED';
const isUpcoming = (item: BookedAppointment, now: number) => isOpen(item) && new Date(item.endTime).getTime() >= now;

function ModeChip({ mode }: { mode?: string | null }) {
  if (!mode) return null;
  const upper = mode.toUpperCase();
  const Icon = upper === 'MEET' ? VideoCamera : upper === 'OFFLINE' ? MapPin : ChatCircle;
  const label = upper === 'MEET' ? 'Meet' : upper === 'OFFLINE' ? 'In person' : 'Chat';
  return (
    <span className="inline-flex items-center gap-1 rounded-sm bg-surface-page px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary ring-1 ring-inset ring-line">
      <Icon className="size-3 text-ink-muted" aria-hidden />
      {label}
    </span>
  );
}

export function StudentAppointments({
  appointments,
  isLoading,
  isError,
  onRetry,
  selectedAppointmentId,
  onViewDetails,
  className,
}: {
  appointments: BookedAppointment[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  selectedAppointmentId?: string | null;
  onViewDetails: (appointment: BookedAppointment) => void;
  /** Sizing from the page, e.g. to fill a workspace column. The list scrolls inside. */
  className?: string;
}) {
  const [tab, setTab] = useState<'upcoming' | 'history'>('upcoming');
  const [cancelling, setCancelling] = useState<BookedAppointment | null>(null);
  const [rescheduling, setRescheduling] = useState<BookedAppointment | null>(null);

  const now = Date.now();
  const all = [...(appointments ?? [])];
  const upcoming = all.filter((item) => isUpcoming(item, now)).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const history = all.filter((item) => !isUpcoming(item, now)).sort((a, b) => b.startTime.localeCompare(a.startTime));
  const visible = tab === 'upcoming' ? upcoming : history;

  return (
    <section className={cn(studentPaneClass, className)}>
      <div className={cn(studentPaneHeaderClass, 'flex-wrap gap-2')}>
        <h2 className="text-sm font-semibold tracking-tight text-ink-primary">My Appointments</h2>
        <div className={studentSegmentListClass} role="tablist" aria-label="Appointment list">
          {(
            [
              ['upcoming', `Upcoming (${upcoming.length})`],
              ['history', `History (${history.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(studentSegmentClass(tab === key), 'px-2.5 py-1 text-xs tabular-nums')}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={cn(studentPaneScrollClass, 'p-3')}>
        {isLoading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-lg bg-line-soft" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
            <p className="text-sm font-semibold text-ink-primary">Unable to load your appointments</p>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex h-8 items-center rounded-md border border-line bg-white px-3 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-surface-hover"
            >
              Try again
            </button>
          </div>
        ) : visible.length === 0 ? (
          <p className="rounded-md bg-surface-page px-4 py-10 text-center text-sm text-ink-muted">
            {tab === 'upcoming' ? 'No upcoming appointments. Pick a slot to book one.' : 'No past appointments yet.'}
          </p>
        ) : (
          <ul className="space-y-2.5">
            {visible.map((item) => {
              const open = isOpen(item);
              const selected = selectedAppointmentId === item.id;
              return (
                <li
                  key={item.id}
                  className={cn(
                    'rounded-lg border p-3 transition-colors',
                    selected
                      ? 'border-brand bg-brand-soft/20 ring-1 ring-inset ring-brand/25'
                      : tab === 'upcoming'
                        ? 'border-line bg-white hover:border-brand/40'
                        : 'border-line-soft bg-surface-page/60 hover:border-line',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[13px] font-semibold tracking-tight tabular-nums text-ink-primary">
                        <CalendarBlank className="size-3.5 shrink-0 text-brand" aria-hidden />
                        <span className="truncate">
                          {formatIsoDay(item.startTime)} · {formatIsoTime(item.startTime)} – {formatIsoTime(item.endTime)}
                        </span>
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary">
                          <UserRound className="size-3.5 text-ink-subtle" aria-hidden />
                          {item.advisorName}
                        </span>
                        <ModeChip mode={item.consultationMode} />
                      </div>
                    </div>
                    <BookingStatusBadge status={item.status} />
                  </div>

                  {item.reason && (
                    <p title={item.reason} className="mt-1.5 truncate text-xs text-ink-muted">
                      {item.reason}
                    </p>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-2">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink transition-colors hover:underline"
                      onClick={() => onViewDetails(item)}
                    >
                      View details <ArrowUpRight className="size-3.5" aria-hidden />
                    </button>

                    {open && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          className="rounded-md border border-line bg-white px-2 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary"
                          onClick={() => setRescheduling(item)}
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          className="rounded-md px-2 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                          onClick={() => setCancelling(item)}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <CancelAppointmentModal item={cancelling} onClose={() => setCancelling(null)} />
      <RescheduleAppointmentModal item={rescheduling} onClose={() => setRescheduling(null)} />
    </section>
  );
}
