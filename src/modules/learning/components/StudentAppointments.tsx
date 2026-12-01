// Student / Appointments: my appointments (Upcoming & History tabs) with compact cards, bulk history delete, and dialogs.

import { useState } from 'react';
import { cn } from '@/shared/lib/utils';
import type { BookedAppointment } from '../../appointment/types/appointment';
import { DeleteHistoryAppointmentsModal, HistoryBulkToolbar } from './DeleteHistoryAppointmentsModal';
import { StudentAppointmentCard } from './StudentAppointmentCard';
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
  selectedAppointmentId,
  onViewDetails,
  onDeletedAppointments,
  className,
}: {
  appointments: BookedAppointment[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  selectedAppointmentId?: string | null;
  onViewDetails: (appointment: BookedAppointment) => void;
  onDeletedAppointments?: (ids: string[]) => void;
  /** Sizing from the page, e.g. to fill a workspace column. The list scrolls inside. */
  className?: string;
}) {
  const [tab, setTab] = useState<'upcoming' | 'history'>('upcoming');
  const [cancelling, setCancelling] = useState<BookedAppointment | null>(null);
  const [rescheduling, setRescheduling] = useState<BookedAppointment | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDeleteIds, setConfirmDeleteIds] = useState<string[]>([]);

  const now = Date.now();
  const all = [...(appointments ?? [])];
  const upcoming = all.filter((item) => isUpcoming(item, now)).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const history = all.filter((item) => !isUpcoming(item, now)).sort((a, b) => b.startTime.localeCompare(a.startTime));
  const visible = tab === 'upcoming' ? upcoming : history;

  const historyIdSet = new Set(history.map((item) => item.id));
  const activeSelectedIds = selectedIds.filter((id) => historyIdSet.has(id));
  const allHistorySelected = history.length > 0 && activeSelectedIds.length === history.length;

  const exitSelection = () => {
    setSelecting(false);
    setSelectedIds([]);
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    setSelectedIds(allHistorySelected ? [] : history.map((item) => item.id));
  };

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
              onClick={() => {
                setTab(key);
                exitSelection();
              }}
              className={cn(studentSegmentClass(tab === key), 'px-2.5 py-1 text-xs tabular-nums')}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'history' && !isLoading && !isError && history.length > 0 && (
        <HistoryBulkToolbar
          totalCount={history.length}
          selecting={selecting}
          selectedCount={activeSelectedIds.length}
          allSelected={allHistorySelected}
          onStartSelect={() => setSelecting(true)}
          onCancelSelect={exitSelection}
          onToggleSelectAll={toggleSelectAll}
          onRequestDelete={() => setConfirmDeleteIds(activeSelectedIds)}
        />
      )}

      <div className={cn(studentPaneScrollClass, 'p-2.5')}>
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-lg bg-line-soft" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
            <p className="text-sm font-semibold text-ink-primary">Unable to load your appointments</p>
            <button
              type="button"
              onClick={onRetry}
              className={cn(
                'inline-flex h-8 items-center rounded-md border border-line bg-white px-3 text-[13px]',
                'font-semibold text-ink-secondary transition-colors hover:bg-surface-hover',
              )}
            >
              Try again
            </button>
          </div>
        ) : visible.length === 0 ? (
          <p className="rounded-md bg-surface-page px-4 py-10 text-center text-sm text-ink-muted">
            {tab === 'upcoming' ? 'No upcoming appointments. Pick a slot to book one.' : 'No past appointments yet.'}
          </p>
        ) : (
          <ul className="space-y-2">
            {visible.map((item) => (
              <StudentAppointmentCard
                key={item.id}
                item={item}
                isOpen={isOpen(item)}
                isUpcomingTab={tab === 'upcoming'}
                selected={selectedAppointmentId === item.id}
                selectable={tab === 'history' && selecting}
                checked={activeSelectedIds.includes(item.id)}
                onToggleSelect={toggleSelectId}
                onViewDetails={onViewDetails}
                onReschedule={setRescheduling}
                onCancel={setCancelling}
              />
            ))}
          </ul>
        )}
      </div>

      <CancelAppointmentModal item={cancelling} onClose={() => setCancelling(null)} />
      <RescheduleAppointmentModal item={rescheduling} onClose={() => setRescheduling(null)} />
      <DeleteHistoryAppointmentsModal
        ids={confirmDeleteIds}
        onClose={() => setConfirmDeleteIds([])}
        onDeleted={(ids) => {
          exitSelection();
          onDeletedAppointments?.(ids);
        }}
      />
    </section>
  );
}
