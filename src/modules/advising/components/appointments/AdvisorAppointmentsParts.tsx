// DataTable column definitions and header/KPI section for AdvisorAppointments.

import { CalendarBlank as CalendarDays, Clock as Clock3 } from '@phosphor-icons/react';
import type { DataTableColumnDef } from '../../../../shared/components/common/DataTable';
import { BookingStatusBadge } from '../../../appointment/components/AppointmentBits';
import { formatIsoDay, formatIsoTime } from '../../../../shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { AdminStatTile, type AdminStatTone } from '../../../management/components/AdminStatTile';

function initialsOf(name: string | null | undefined) {
  return (name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function buildAdvisorAppointmentColumns(
  onSelect: (appointment: AdvisorAppointment) => void,
): DataTableColumnDef<AdvisorAppointment>[] {
  return [
    {
      accessorKey: 'studentName',
      header: 'Student',
      cell: ({ row }) => {
        const a = row.original;
        return (
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink-primary text-[13px] font-semibold text-surface-page"
            >
              {initialsOf(a.studentName)}
            </span>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => onSelect(a)}
                className="block max-w-full truncate text-left text-[15px] font-semibold text-ink-primary hover:text-brand hover:underline"
              >
                {a.studentName ?? '—'}
              </button>
              <p className="mt-0.5 truncate font-mono text-xs text-ink-secondary">
                {a.studentCode ?? '—'} · {formatIsoDay(a.startTime)}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'startTime',
      header: 'Schedule',
      cell: ({ row }) => {
        const a = row.original;
        return (
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-primary">
              <CalendarDays className="size-3.5 text-brand" aria-hidden />
              {formatIsoDay(a.startTime)}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-ink-muted">
              <Clock3 className="size-3.5 text-ink-subtle" aria-hidden />
              {formatIsoTime(a.startTime)} – {formatIsoTime(a.endTime)}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: 'reason',
      header: 'Reason',
      enableSorting: false,
      cell: ({ row }) => (
        <p className="max-w-64 truncate text-sm font-medium text-ink-secondary" title={row.original.reason ?? undefined}>
          {row.original.reason ?? '—'}
        </p>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      enableSorting: false,
      cell: ({ row }) => <BookingStatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      meta: { align: 'right' },
      cell: ({ row }) => (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onSelect(row.original)}
            className="inline-flex h-9 items-center rounded-md bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            Details
          </button>
        </div>
      ),
    },
  ];
}

interface AdvisorAppointmentsHeroProps {
  view: 'calendar' | 'list';
  stats: { total: number; upcoming: number; pending: number; completed: number };
  onToggleView: () => void;
}

export function AdvisorAppointmentsHero({ view, stats, onToggleView }: AdvisorAppointmentsHeroProps) {
  const kpis: { label: string; sub: string; value: string; tone: AdminStatTone }[] = [
    { label: 'Total', sub: 'all appointments', value: String(stats.total), tone: 'neutral' },
    { label: 'Upcoming', sub: 'scheduled ahead', value: String(stats.upcoming), tone: 'brand' },
    { label: 'Pending', sub: 'needs response', value: String(stats.pending), tone: 'warning' },
    { label: 'Completed', sub: 'done', value: String(stats.completed), tone: 'success' },
  ];

  return (
    <>
      <div className="relative overflow-hidden rounded-lg bg-brand px-6 py-7 text-white shadow-2xs sm:px-8 sm:py-8">
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-[26px] font-semibold leading-tight tracking-tight">
              <CalendarDays className="size-7" aria-hidden />
              My Appointments
            </h1>
            <p className="mt-2 max-w-xl text-sm font-medium leading-relaxed text-white/90">
              {stats.pending > 0
                ? `${stats.pending} pending request${stats.pending === 1 ? '' : 's'} need your response.`
                : 'No pending requests right now. Nice work!'}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleView}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-white px-5 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft"
          >
            {view === 'calendar' ? 'Switch to List' : 'Switch to Calendar'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((s) => (
          <AdminStatTile
            key={s.label}
            icon={<CalendarDays aria-hidden />}
            label={s.label}
            value={s.value}
            meta={s.sub}
            tone={s.tone}
          />
        ))}
      </div>
    </>
  );
}
