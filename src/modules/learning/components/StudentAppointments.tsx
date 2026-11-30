// Student / Appointments: my appointments (upcoming and history) with cancel and reschedule dialogs.

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { cn } from '@/shared/lib/utils';
import { formatIsoDay, formatIsoTime } from '../../../shared/lib/appointmentDate';
import { BookingStatusBadge } from '../../appointment/components/AppointmentBits';
import { StudentAppointmentDetailModal } from '../../appointment/components/StudentAppointmentDetailModal';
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

export function StudentAppointments({
  appointments,
  isLoading,
  isError,
  onRetry,
  className,
}: {
  appointments: BookedAppointment[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  /** Sizing from the page, e.g. to fill a workspace column. The list scrolls inside. */
  className?: string;
}) {
  const [tab, setTab] = useState<'upcoming' | 'history'>('upcoming');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const linkedId = searchParams.get('appointment');
    if (linkedId) setDetailId(linkedId);
  }, [searchParams]);
  const [cancelling, setCancelling] = useState<BookedAppointment | null>(null);
  const [rescheduling, setRescheduling] = useState<BookedAppointment | null>(null);

  const now = Date.now();
  const all = [...(appointments ?? [])];
  const upcoming = all.filter((item) => isUpcoming(item, now)).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const history = all.filter((item) => !isUpcoming(item, now)).sort((a, b) => b.startTime.localeCompare(a.startTime));
  const visible = tab === 'upcoming' ? upcoming : history;

  return (
    <section className={cn(studentPaneClass, className)}>
      <div className={cn(studentPaneHeaderClass, 'flex-wrap')}>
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
              className={cn(studentSegmentClass(tab === key), 'px-2.5 py-1 text-xs')}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={studentPaneScrollClass}>
      {isLoading ? (
        <div className="space-y-3 p-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-md bg-line-soft" />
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
        <p className="px-4 py-10 text-center text-sm text-ink-muted">
          {tab === 'upcoming' ? 'No upcoming appointments. Pick a slot to book one.' : 'No past appointments yet.'}
        </p>
      ) : (
        <ul className="divide-y divide-line-soft">
          {visible.map((item) => (
            <li key={item.id} className="px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold tracking-tight text-ink-primary">
                    {formatIsoDay(item.startTime)} · {formatIsoTime(item.startTime)} – {formatIsoTime(item.endTime)}
                  </p>
                  <p className="mt-0.5 text-[13px] text-ink-muted">{item.advisorName}</p>
                  {item.reason && <p className="mt-1 line-clamp-2 text-[13px] text-ink-muted">{item.reason}</p>}
                </div>
                <BookingStatusBadge status={item.status} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-[12px] font-semibold">
                <button
                  type="button"
                  className="text-brand-ink transition-colors hover:underline"
                  onClick={() => setDetailId(item.id)}
                >
                  View details
                </button>
                {isOpen(item) && (
                  <>
                    <button
                      type="button"
                      className="text-ink-secondary transition-colors hover:underline"
                      onClick={() => setRescheduling(item)}
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      className="text-red-600 transition-colors hover:underline"
                      onClick={() => setCancelling(item)}
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      </div>

      <StudentAppointmentDetailModal id={detailId} onClose={() => {
        setDetailId(null);
        setSearchParams((current) => { current.delete('appointment'); return current; });
      }} />
      <CancelAppointmentModal item={cancelling} onClose={() => setCancelling(null)} />
      <RescheduleAppointmentModal item={rescheduling} onClose={() => setRescheduling(null)} />
    </section>
  );
}
