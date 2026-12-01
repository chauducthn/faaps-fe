// Advisor ticket queue: status tabs, scope filter, the shared ticket table and the chat modal.
//
// The table itself owns the tab and the scope, because both change the query. The page owns
// the search field and the stat tiles, and receives the row counts per status back so the
// tiles and the tab badges always agree with what is on screen.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Pagination } from '../../management/components/Pagination';
import { TableBody, TableHead, TableShell } from '../../../shared/components/common/table/TablePrimitives';
import { apiMessage } from '../../../shared/lib/apiMessage';
import { AdvisorRequestDetailModal } from './AdvisorRequestDetailModal';
import { RequestTableRow } from './RequestListRow';
import { RequestListToolbar, type RequestTabKey } from './RequestListToolbar';
import { RequestTableState } from './RequestTableState';
import { useAdvisorAdvisingRequests } from '../hooks/queries/useAdvisorQueries';
import { useRequestDeepLink } from '../hooks/useRequestDeepLink';
import { advisorService } from '../services/advisorService';
import type { AdvisingRequest, AdvisingRequestScope } from '../types/advising';
import { sortAdvisingRequests } from '../utils/requestSorting';

const PAGE_SIZE = 10;
const CLOSED = new Set(['RESOLVED', 'REJECTED', 'CANCELLED']);
const COLUMNS = ['Student', 'Type', 'Title', 'Submitted', 'Status', 'Major Group', 'Handled by'];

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
  /** The search term owned by the page; it is sent to the API and applied again locally. */
  search?: string;
  /** Reports the row counts per status back to the page. */
  onCountsChange?: (counts: RequestTabCounts) => void;
  /** Fill a contained 100vh card: pin toolbar and pagination, scroll only the table body. */
  contained?: boolean;
  /** Optional control rendered at the trailing edge of the toolbar (e.g. search field). */
  toolbarEnd?: ReactNode;
}

export function RequestListTable({
  search = '',
  onCountsChange,
  contained = false,
  toolbarEnd,
}: RequestListTableProps) {
  const [tab, setTab] = useState<RequestTabKey>('PENDING');
  const [scope, setScope] = useState<AdvisingRequestScope>('ALL');
  const [page, setPage] = useState(0);
  const [active, setActive] = useState<AdvisingRequest | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  useRequestDeepLink(setActive);

  const { data, isLoading, isError, refetch } = useAdvisorAdvisingRequests({
    status: tab,
    search: search || undefined,
    scope,
  });

  // The backend filters too; filtering again keeps the view right if it ignores a parameter.
  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const matched = (data ?? []).filter(
      (r) => matchesTab(r, tab) && (scope !== 'MINE' || r.participatedByMe) && matchesKeyword(r, keyword),
    );
    return sortAdvisingRequests(matched, tab);
  }, [data, tab, search, scope]);

  const rows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  // The counts describe the whole queue, so they are only sent when the scope is the full one.
  useEffect(() => {
    if (!onCountsChange) return;
    if (scope !== 'ALL') return;
    const all = data ?? [];
    onCountsChange({
      pending: all.filter((r) => r.status === 'PENDING').length,
      inProgress: all.filter((r) => r.status === 'IN_PROGRESS').length,
      resolved: all.filter((r) => CLOSED.has(r.status)).length,
    });
  }, [data, scope, onCountsChange]);

  /** Claiming does not lock the ticket: other advisors can still reply in the thread. */
  const claim = async (request: AdvisingRequest) => {
    if (claimingId) return;
    setClaimingId(request.id);
    try {
      await advisorService.claimRequest(request.id);
      toast.success('Request claimed', { description: 'You can now chat with the student.' });
      await refetch();
      setActive({ ...request, status: 'IN_PROGRESS' });
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setClaimingId(null);
    }
  };

  const toolbar = (
    <RequestListToolbar
      tab={tab}
      scope={scope}
      onTab={(next) => { setTab(next); setPage(0); }}
      onScope={(next) => { setScope(next); setPage(0); }}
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
          <TableHead align="right" className="whitespace-nowrap">Actions</TableHead>
        </tr>
      </thead>
      <TableBody>
        {isLoading || (isError && !data) || rows.length === 0 ? (
          <RequestTableState
            cols={COLUMNS.length + 1}
            loading={isLoading}
            error={isError && !data}
            empty={search ? 'No requests match your search.' : 'No requests found.'}
            searching={search.trim().length > 0}
            onRetry={() => refetch()}
          />
        ) : (
          rows.map((r) => (
            <RequestTableRow
              key={r.id}
              request={r}
              claiming={claimingId === r.id}
              onClaim={() => void claim(r)}
              onOpen={() => setActive(r)}
            />
          ))
        )}
      </TableBody>
    </TableShell>
  );

  const pagination = (
    <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} noun="requests" onChange={setPage} bare={!contained} />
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
