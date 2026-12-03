// Column definitions for the Student Advising Requests table inside Book Appointment.

import { cn } from '@/shared/lib/utils';
import type { StaticColumn } from '@/shared/components/common/table/StaticTable';
import { RequestStatusBadge } from '@/modules/advising/components/RequestStatusBadge';
import { RequestTypeLabel } from '@/modules/advising/components/RequestTypeLabel';
import type { AdvisingRequest } from '@/modules/advising/types/advising';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

export function buildBookingTicketColumns(onOpen: (id: string) => void): StaticColumn<AdvisingRequest>[] {
  return [
    {
      key: 'title',
      header: 'Title',
      sortValue: (r) => r.title,
      headerClassName: 'min-w-[200px]',
      cellClassName: 'min-w-[200px] max-w-[300px]',
      render: (r) => (
        <button type="button" onClick={() => onOpen(r.id)} className="block w-full min-w-0 text-left">
          <p className="truncate text-[13px] font-semibold text-ink-primary hover:text-brand-ink hover:underline">
            {r.title}
          </p>
          {r.description && <p className="mt-0.5 truncate text-xs text-ink-muted">{r.description}</p>}
        </button>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      sortValue: (r) => r.requestType,
      headerClassName: 'w-[140px]',
      cellClassName: 'whitespace-nowrap',
      render: (r) => <RequestTypeLabel requestType={r.requestType} />,
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      sortValue: (r) => r.status,
      headerClassName: 'w-[120px]',
      cellClassName: 'whitespace-nowrap',
      render: (r) => <RequestStatusBadge status={r.status} />,
    },
    {
      key: 'advisor',
      header: 'Advisor',
      sortValue: (r) => r.advisorName ?? '',
      headerClassName: 'w-[140px]',
      cellClassName: 'whitespace-nowrap text-[13px] text-ink-secondary',
      render: (r) => r.advisorName ?? <span className="text-ink-subtle">—</span>,
    },
    {
      key: 'updated',
      header: 'Updated',
      align: 'right',
      sortValue: (r) => r.updatedAt || r.createdAt,
      headerClassName: 'w-[116px]',
      cellClassName: 'whitespace-nowrap tabular-nums text-xs text-ink-muted',
      render: (r) => formatDate(r.updatedAt || r.createdAt),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      headerClassName: 'w-[76px]',
      cellClassName: 'whitespace-nowrap',
      render: (r) => (
        <button
          type="button"
          onClick={() => onOpen(r.id)}
          className={cn(
            'inline-flex h-7 items-center rounded-md border border-line bg-white px-2.5 text-xs font-medium',
            'text-ink-secondary transition-colors hover:border-brand/40 hover:bg-surface-hover hover:text-brand-ink',
          )}
        >
          View
        </button>
      ),
    },
  ];
}
