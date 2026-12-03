// Filterable, searchable table of the student's Advising Requests inside Book Appointment.

import { useMemo, useState } from 'react';
import { MagnifyingGlass, Ticket } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StaticTable } from '@/shared/components/common/table/StaticTable';
import { studentSegmentClass, studentSegmentListClass } from '@/shared/components/learning/studentStyles';
import type { AdvisingRequest, AdvisingRequestType } from '@/modules/advising/types/advising';
import { buildBookingTicketColumns } from './bookingTicketColumns';

type StatusTab = 'ALL' | 'PENDING' | 'IN_PROGRESS' | 'CLOSED';
const CLOSED_STATUSES = new Set(['RESOLVED', 'REJECTED', 'CANCELLED']);

const TYPE_OPTIONS: { value: '' | AdvisingRequestType; label: string }[] = [
  { value: '', label: 'All types' },
  { value: 'PLAN_REVIEW', label: 'Plan review' },
  { value: 'COURSE_SELECTION', label: 'Course selection' },
  { value: 'ACADEMIC_GUIDANCE', label: 'Academic guidance' },
  { value: 'GRADUATION_CHECK', label: 'Graduation check' },
  { value: 'OTHER', label: 'Other' },
];

interface BookingTicketTableProps {
  requests: AdvisingRequest[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onOpen: (id: string) => void;
}

export function BookingTicketTable({
  requests,
  isLoading,
  isError,
  onRetry,
  onOpen,
}: BookingTicketTableProps) {
  const [statusTab, setStatusTab] = useState<StatusTab>('ALL');
  const [typeFilter, setTypeFilter] = useState<'' | AdvisingRequestType>('');
  const [search, setSearch] = useState('');

  const counts = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let closed = 0;
    for (const r of requests) {
      if (r.status === 'PENDING') pending += 1;
      else if (r.status === 'IN_PROGRESS') inProgress += 1;
      else if (CLOSED_STATUSES.has(r.status)) closed += 1;
    }
    return { all: requests.length, pending, inProgress, closed };
  }, [requests]);

  const filtered = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return requests
      .filter((r) => {
        if (statusTab === 'PENDING' && r.status !== 'PENDING') return false;
        if (statusTab === 'IN_PROGRESS' && r.status !== 'IN_PROGRESS') return false;
        if (statusTab === 'CLOSED' && !CLOSED_STATUSES.has(r.status)) return false;
        if (typeFilter && r.requestType !== typeFilter) return false;
        if (!kw) return true;
        return (
          (r.title ?? '').toLowerCase().includes(kw) ||
          (r.description ?? '').toLowerCase().includes(kw) ||
          (r.advisorName ?? '').toLowerCase().includes(kw)
        );
      })
      .sort((a, b) => (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt));
  }, [requests, statusTab, typeFilter, search]);

  const columns = useMemo(() => buildBookingTicketColumns(onOpen), [onOpen]);

  const tabs: [StatusTab, string][] = [
    ['ALL', `All (${counts.all})`],
    ['PENDING', `Pending (${counts.pending})`],
    ['IN_PROGRESS', `In progress (${counts.inProgress})`],
    ['CLOSED', `Closed (${counts.closed})`],
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-surface-page/50 px-3 py-2">
        <div className={cn(studentSegmentListClass, 'h-8')} role="tablist" aria-label="Filter requests by status">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={statusTab === key}
              onClick={() => setStatusTab(key)}
              className={cn(studentSegmentClass(statusTab === key), 'px-2.5 text-xs tabular-nums')}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter requests by type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as '' | AdvisingRequestType)}
            className={
              'h-8 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-ink-primary ' +
              'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15'
            }
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <label className="relative">
            <MagnifyingGlass
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle"
              aria-hidden
            />
            <input
              type="search"
              aria-label="Search advising requests"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or advisor..."
              className={
                'h-8 w-48 rounded-md border border-line bg-white pl-8 pr-2.5 text-xs text-ink-primary ' +
                'placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15'
              }
            />
          </label>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
        <StaticTable
          stickyHeader
          columns={columns}
          rows={filtered}
          rowKey={(r) => r.id}
          loading={isLoading}
          error={isError ? 'Could not load your advising requests.' : undefined}
          onRetry={onRetry}
          emptyTitle="No advising requests found"
          emptyDescription={
            search.trim() || statusTab !== 'ALL' || typeFilter
              ? 'Try clearing your search or filters.'
              : 'Send a new ticket on the right to start a conversation with your advisor.'
          }
          emptyIcon={<Ticket className="size-5" aria-hidden />}
          className="rounded-none border-0 bg-white shadow-none"
        />
      </div>
    </div>
  );
}
