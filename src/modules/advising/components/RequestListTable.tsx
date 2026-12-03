// Advisor ticket table for students assigned to the advisor (no open-pool scope switch).

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pagination } from '../../management/components/Pagination';
import { TableBody, TableHead, TableShell } from '../../../shared/components/common/table/TablePrimitives';
import { AdvisorRequestDetailModal } from './AdvisorRequestDetailModal';
import { RequestTableRow } from './RequestListRow';
import { RequestListToolbar, type RequestTabKey } from './RequestListToolbar';
import { RequestTableState } from './RequestTableState';
import { useAdvisorAdvisingRequests } from '../hooks/queries/useAdvisorQueries';
import { useRequestDeepLink } from '../hooks/useRequestDeepLink';
import type { AdvisingRequest } from '../types/advising';
import { sortAdvisingRequests } from '../utils/requestSorting';

const PAGE_SIZE = 10;
const CLOSED = new Set(['RESOLVED', 'REJECTED', 'CANCELLED']);
const COLUMNS = ['Student', 'Type', 'Title', 'Submitted', 'Status', 'Major Group'];

function matchesTab(request: AdvisingRequest, tab: RequestTabKey) {
  return tab === 'RESOLVED' ? CLOSED.has(request.status) : request.status === tab;
}

function matchesKeyword(request: AdvisingRequest, keyword: string) {
  if (!keyword) return true;
  return (
    request.title?.toLowerCase().includes(keyword) ||
    request.studentName?.toLowerCase().includes(keyword) ||
    (request.studentCode ?? '').toLowerCase().includes(keyword)
  );
}

/** Row counts per status, so the stat tiles and the tab badges share one source. */
export interface RequestTabCounts {
  pending: number;
  inProgress: number;
  resolved: number;
}

interface RequestListTableProps {
  search?: string;
  onCountsChange?: (counts: RequestTabCounts) => void;
  contained?: boolean;
  toolbarEnd?: ReactNode;
}

export function RequestListTable({
  search = '',
  onCountsChange,
  contained = false,
  toolbarEnd,
}: RequestListTableProps) {
  const [tab, setTab] = useState<RequestTabKey>('PENDING');
  const [page, setPage] = useState(0);
  const [active, setActive] = useState<AdvisingRequest | null>(null);
  useRequestDeepLink(setActive);

  const { data, isLoading, isError, refetch } = useAdvisorAdvisingRequests({
    search: search || undefined,
  });

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const matched = (data ?? []).filter((r) => matchesTab(r, tab) && matchesKeyword(r, keyword));
    return sortAdvisingRequests(matched, tab);
  }, [data, tab, search]);

  const rows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  useEffect(() => {
    if (!onCountsChange) return;
    const all = data ?? [];
    onCountsChange({
      pending: all.filter((r) => r.status === 'PENDING').length,
      inProgress: all.filter((r) => r.status === 'IN_PROGRESS').length,
      resolved: all.filter((r) => CLOSED.has(r.status)).length,
    });
  }, [data, onCountsChange]);

  const toolbar = (
    <RequestListToolbar
      tab={tab}
      onTab={(next) => {
        setTab(next);
        setPage(0);
      }}
    />
  );

  const tableContent = (
    <TableShell
      stickyHeader={contained}
      className={contained ? 'min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white' : undefined}
    >
      <thead>
        <tr>
          {COLUMNS.map((label) => (
            <TableHead key={label} className={label === 'Title' ? undefined : 'whitespace-nowrap'}>
              {label}
            </TableHead>
          ))}
          <TableHead align="right" className="whitespace-nowrap">
            Actions
          </TableHead>
        </tr>
      </thead>
      <TableBody>
        {isLoading || (isError && !data) || rows.length === 0 ? (
          <RequestTableState
            cols={COLUMNS.length + 1}
            loading={isLoading}
            error={isError && !data}
            empty={search ? 'No tickets match your search.' : 'No tickets found.'}
            searching={search.trim().length > 0}
            onRetry={() => refetch()}
          />
        ) : (
          rows.map((r) => <RequestTableRow key={r.id} request={r} onOpen={() => setActive(r)} />)
        )}
      </TableBody>
    </TableShell>
  );

  const pagination = (
    <Pagination
      page={page}
      pageSize={PAGE_SIZE}
      total={filtered.length}
      noun="tickets"
      onChange={setPage}
      bare={!contained}
    />
  );

  return (
    <>
      {contained ? (
        <>
          <div
            className={
              'flex shrink-0 flex-wrap items-center justify-between gap-2.5 ' +
              'border-b border-line-soft bg-surface-page/50 px-4 py-3'
            }
          >
            <div className="flex flex-wrap items-center gap-2">{toolbar}</div>
            {toolbarEnd}
          </div>
          {tableContent}
          {pagination}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">{toolbar}</div>
          <div className="mt-4 overflow-x-auto rounded-lg border border-line">{tableContent}</div>
          <div className="mt-5">{pagination}</div>
        </>
      )}
      <AdvisorRequestDetailModal request={active} onClose={() => setActive(null)} />
    </>
  );
}
