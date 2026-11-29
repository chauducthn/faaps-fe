// DataTable column definitions for the advisor Appointments list view.
//
// The list view mirrors the admin Appointments page: neutral avatar, a date cell with a
// calendar tile, a status pill and a compact "View" action on the right.

import { CalendarBlank as CalendarDays, Clock as Clock3 } from '@phosphor-icons/react';
import type { DataTableColumnDef } from '../../../../shared/components/common/DataTable';
import { BookingStatusBadge } from '../../../appointment/components/AppointmentBits';
import { formatIsoDay, formatIsoTime } from '../../../../shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { initialsOf } from '../../../../shared/components/common/UserAvatar';
import { ViewActionButton } from '../../../management/components/appointments/ViewActionButton';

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
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand-ink ring-1 ring-inset ring-brand/15"
            >
              {initialsOf(a.studentName)}
            </span>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => onSelect(a)}
                className="block max-w-full truncate text-left text-[13px] font-semibold text-ink-primary hover:text-brand hover:underline"
              >
                {a.studentName ?? '—'}
              </button>
              <p className="mt-0.5 truncate font-mono text-[11px] text-ink-secondary">
                {a.studentCode ?? '—'}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'startTime',
      header: 'Date & Time',
      cell: ({ row }) => {
        const a = row.original;
        return (
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand ring-1 ring-inset ring-brand/15"
            >
              <CalendarDays className="size-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="whitespace-nowrap text-[13px] font-semibold text-ink-primary">
                {formatIsoDay(a.startTime)}
              </p>
              <p className="flex items-center gap-1 whitespace-nowrap text-[12px] tabular-nums text-ink-muted">
                <Clock3 className="size-3 text-ink-subtle" aria-hidden />
                {formatIsoTime(a.startTime)} – {formatIsoTime(a.endTime)}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'reason',
      header: 'Reason',
      enableSorting: false,
      cell: ({ row }) => (
        <p className="max-w-64 truncate text-[13px] text-ink-secondary" title={row.original.reason ?? undefined}>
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
          <ViewActionButton label={row.original.studentName ?? 'Unknown'} onClick={() => onSelect(row.original)} />
        </div>
      ),
    },
  ];
}
