import { useMemo, useState } from 'react';
import { CalendarBlank, Clock } from '@phosphor-icons/react';
import { AdvisorCalendarWidget } from './AdvisorCalendarWidget';
import { useAllAdvisorAppointments } from '../../../appointment/hooks/queries/useAppointmentQueries';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { AppointmentActionModal } from '../../../appointment/components/AppointmentActionModal';
import { AdminStatTile } from '../../../management/components/AdminStatTile';

export function AppointmentsTab() {
  const query = useAllAdvisorAppointments();
  const [selected, setSelected] = useState<AdvisorAppointment | null>(null);
  const items = query.data ?? [];
  const now = Date.now();
  const pending = useMemo(() => items.filter((item) => item.status === 'PENDING')
    .sort((a, b) => a.startTime.localeCompare(b.startTime)).slice(0, 8), [items]);
  const today = items.filter((item) => new Date(item.startTime).toDateString() === new Date().toDateString()).length;
  const awaiting = items.filter((item) => item.status === 'AWAITING_REPORT').length;
  const thisWeek = items.filter((item) => new Date(item.startTime).getTime() >= now
    && new Date(item.startTime).getTime() <= now + 7 * 86400000).length;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        <AdminStatTile icon={<Clock aria-hidden />} label="Pending" value={String(pending.length)} meta="awaiting a decision" tone="warning" />
        <AdminStatTile icon={<CalendarBlank aria-hidden />} label="Today" value={String(today)} meta="scheduled appointments" tone="neutral" />
        <AdminStatTile icon={<Clock aria-hidden />} label="Awaiting report" value={String(awaiting)} meta="follow up after session" tone="brand" />
        <AdminStatTile icon={<CalendarBlank aria-hidden />} label="This week" value={String(thisWeek)} meta="upcoming appointments" tone="success" />
      </div>

      <div className="grid min-h-0 gap-4 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <AdvisorCalendarWidget onSelect={setSelected} />
        <section className="flex min-h-64 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
          <header className="border-b border-line-soft px-4 py-3">
            <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Pending requests</h2>
            <p className="mt-0.5 text-xs text-ink-muted">Review the next appointments awaiting confirmation.</p>
          </header>
          <div className="min-h-0 flex-1 divide-y divide-line-soft overflow-y-auto">
            {pending.length === 0 ? (
              <p className="p-4 text-sm text-ink-muted">No pending appointment requests.</p>
            ) : pending.map((item) => (
              <button key={item.id} type="button" onClick={() => setSelected(item)}
                className="block w-full p-4 text-left transition-colors hover:bg-surface-hover motion-reduce:transition-none">
                <span className="block truncate text-sm font-semibold text-ink-primary">{item.studentName}</span>
                <span className="mt-1 block text-xs text-ink-muted">
                  {new Date(item.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                  {item.consultationMode ? ` · ${item.consultationMode}` : ''}
                </span>
                <span className="mt-1 block line-clamp-2 text-xs text-ink-secondary">{item.reason}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
      <AppointmentActionModal appointment={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
