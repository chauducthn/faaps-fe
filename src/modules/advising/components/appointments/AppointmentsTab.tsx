import { useEffect, useMemo, useState } from 'react';
import { CalendarBlank, Clock } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { AdvisorCalendarWidget } from './AdvisorCalendarWidget';
import { useAllAdvisorAppointments } from '../../../appointment/hooks/queries/useAppointmentQueries';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { AppointmentActionModal } from '../../../appointment/components/AppointmentActionModal';
import { AdminStatTile } from '../../../management/components/AdminStatTile';
import { appointmentService } from '../../../appointment/services/appointmentService';

export function AppointmentsTab() {
  const query = useAllAdvisorAppointments();
  const [selected, setSelected] = useState<AdvisorAppointment | null>(null);
  const [params] = useSearchParams();
  const [view, setView] = useState<'week' | 'month' | 'list'>('week');
  const [month, setMonth] = useState(() => new Date());
  const [mode, setMode] = useState('');
  const [status, setStatus] = useState('');
  const google = useQuery({ queryKey: ['advisor', 'google-calendar-status'], queryFn: appointmentService.getGoogleCalendarStatus });
  const items = query.data ?? [];
  useEffect(() => {
    const linkedId = params.get('appointment');
    if (linkedId) setSelected(items.find((item) => item.id === linkedId) ?? null);
  }, [items, params]);
  const visible = items.filter((item) => (!mode || item.consultationMode === mode) && (!status || item.status === status));
  const now = Date.now();
  const pending = useMemo(() => items.filter((item) => item.status === 'PENDING')
    .sort((a, b) => a.startTime.localeCompare(b.startTime)).slice(0, 8), [items]);
  const today = items.filter((item) => new Date(item.startTime).toDateString() === new Date().toDateString()).length;
  const awaiting = items.filter((item) => item.status === 'AWAITING_REPORT').length;
  const thisWeek = items.filter((item) => new Date(item.startTime).getTime() >= now
    && new Date(item.startTime).getTime() <= now + 7 * 86400000).length;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {!google.data?.connected && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <span>{google.data?.configured ? 'Connect Google Calendar to create Meet links when confirming appointments.' : 'Google Calendar is not configured. Paste a Meet link when confirming.'}</span>
        {google.data?.configured && <button type="button" onClick={async () => { const result = await appointmentService.connectGoogleCalendar(); window.location.assign(result.authUrl); }}
          className="rounded-md bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white">Connect Google Calendar</button>}
      </div>}
      <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        <AdminStatTile icon={<Clock aria-hidden />} label="Pending" value={String(items.filter((item) => item.status === 'PENDING').length)} meta="awaiting a decision" tone="warning" />
        <AdminStatTile icon={<CalendarBlank aria-hidden />} label="Today" value={String(today)} meta="scheduled appointments" tone="neutral" />
        <AdminStatTile icon={<Clock aria-hidden />} label="Awaiting report" value={String(awaiting)} meta="follow up after session" tone="brand" />
        <AdminStatTile icon={<CalendarBlank aria-hidden />} label="This week" value={String(thisWeek)} meta="upcoming appointments" tone="success" />
      </div>

      <div className="grid min-h-0 gap-4 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-white p-3">
            {(['week', 'month', 'list'] as const).map((option) => <button key={option} type="button" aria-pressed={view === option}
              onClick={() => setView(option)} className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${view === option ? 'bg-brand text-white' : 'bg-surface-page text-ink-secondary'}`}>{option}</button>)}
            <select aria-label="Filter appointment mode" value={mode} onChange={(event) => setMode(event.target.value)} className="h-8 rounded border border-line px-2 text-xs">
              <option value="">All modes</option>{['CHAT', 'MEET', 'OFFLINE'].map((value) => <option key={value}>{value}</option>)}
            </select>
            <select aria-label="Filter appointment status" value={status} onChange={(event) => setStatus(event.target.value)} className="h-8 rounded border border-line px-2 text-xs">
              <option value="">All statuses</option>{['PENDING', 'ACCEPTED', 'AWAITING_REPORT', 'COMPLETED', 'NO_SHOW', 'CANCELLED', 'REJECTED', 'EXPIRED'].map((value) => <option key={value}>{value}</option>)}
            </select>
          </div>
          {view === 'week' && <AdvisorCalendarWidget onSelect={setSelected} mode={mode} status={status} />}
          {view === 'month' && <section className="rounded-lg border border-line bg-white p-4">
            <div className="mb-3 flex items-center gap-3"><button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>Previous</button>
              <h2 className="font-semibold">{month.toLocaleDateString([], { month: 'long', year: 'numeric' })}</h2>
              <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>Next</button></div>
            <div className="grid grid-cols-7 gap-1">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <span key={day} className="p-1 text-center text-xs text-ink-muted">{day}</span>)}
              {Array.from({ length: (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7 }, (_, index) => <span key={`pad-${index}`} />)}
              {Array.from({ length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() }, (_, index) => {
                const day = index + 1;
                const matches = visible.filter((item) => { const date = new Date(item.startTime); return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth() && date.getDate() === day; });
                return <div key={day} className="min-h-20 rounded border border-line-soft p-1 text-xs"><strong>{day}</strong>{matches.map((item) => <button key={item.id} type="button" onClick={() => setSelected(item)} className="mt-1 block w-full truncate rounded bg-brand-soft px-1 py-0.5 text-left text-brand-ink">{new Date(item.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} {item.studentName}</button>)}</div>;
              })}</div>
          </section>}
          {view === 'list' && <section className="divide-y divide-line-soft rounded-lg border border-line bg-white">{visible.map((item) => <button key={item.id} type="button" onClick={() => setSelected(item)} className="flex w-full flex-wrap justify-between gap-2 p-3 text-left text-sm hover:bg-surface-hover">
            <span className="font-semibold">{item.studentName}</span><span>{new Date(item.startTime).toLocaleString()}</span><span>{item.consultationMode ?? '—'} · {item.status}</span>
          </button>)}{visible.length === 0 && <p className="p-4 text-sm text-ink-muted">No appointments match.</p>}</section>}
        </div>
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
