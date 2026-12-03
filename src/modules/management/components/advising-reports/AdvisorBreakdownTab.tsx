// Advisor effectiveness breakdown tab: workload, sessions and queue per advisor, filtered and paginated in memory.

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { MagnifyingGlass, MagnifyingGlassMinus, Users } from '@phosphor-icons/react';
import { EmptyState } from '@/shared/components/common/EmptyState';
import { StaticTable } from '@/shared/components/common/table/StaticTable';
import { useClientPagination } from '@/shared/hooks/useClientPagination';
import { ADMIN_TAB_LIST_CLASS, adminTabClass } from '../AdminTabBar';
import type { AdvisorEffectivenessRow } from '../../services/advising-report.service';
import { buildAdvisorBreakdownColumns } from './advisorBreakdownColumns';
import { REPORT_INPUT_CLASS, REPORT_TABLE_CLASS, ReportPanelTitle, ReportTablePanel } from './ReportTablePanel';

type SortKey = 'completed' | 'assigned' | 'pending' | 'name';
type Scope = 'all' | 'pending';

const SORTERS: Record<SortKey, (a: AdvisorEffectivenessRow, b: AdvisorEffectivenessRow) => number> = {
  completed: (a, b) => b.completedSessions - a.completedSessions || a.fullName.localeCompare(b.fullName),
  assigned: (a, b) => b.assignedStudents - a.assignedStudents,
  pending: (a, b) => b.pendingRequests - a.pendingRequests,
  name: (a, b) => a.fullName.localeCompare(b.fullName),
};

interface AdvisorBreakdownTabProps {
  rows: AdvisorEffectivenessRow[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function AdvisorBreakdownTab({ rows, isLoading, isError, onRetry }: AdvisorBreakdownTabProps) {
  const navigate = useNavigate();
  const [scope, setScope] = useState<Scope>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('completed');

  const pendingCount = useMemo(() => rows.filter((r) => r.pendingRequests > 0).length, [rows]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows
      .filter((r) => scope === 'all' || r.pendingRequests > 0)
      .filter((r) => !q || r.fullName.toLowerCase().includes(q) || r.email.toLowerCase().includes(q))
      .sort(SORTERS[sortBy]);
  }, [rows, scope, search, sortBy]);

  const { pageRows, pagination, resetPage } = useClientPagination(filtered, 10);
  const columns = useMemo(
    () => buildAdvisorBreakdownColumns((id) => navigate(`/admin/appointments?advisorId=${encodeURIComponent(id)}`)),
    [navigate],
  );

  const changeScope = (next: Scope) => {
    setScope(next);
    resetPage();
  };

  const controls = (
    <>
      <label className="relative w-56">
        <MagnifyingGlass className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); resetPage(); }}
          placeholder="Search advisor..."
          aria-label="Search advisors"
          className={`${REPORT_INPUT_CLASS} w-full pl-8`}
        />
      </label>
      <select
        aria-label="Sort advisors"
        value={sortBy}
        onChange={(e) => { setSortBy(e.target.value as SortKey); resetPage(); }}
        className={`${REPORT_INPUT_CLASS} font-medium`}
      >
        <option value="completed">Most completed</option>
        <option value="assigned">Most assigned</option>
        <option value="pending">Most pending</option>
        <option value="name">Name (A-Z)</option>
      </select>
    </>
  );

  const heading = (
    <>
      <ReportPanelTitle icon={<Users aria-hidden />} title="Advisor effectiveness breakdown" />
      <div role="group" aria-label="Filter advisors by queue state" className={ADMIN_TAB_LIST_CLASS}>
        <button type="button" aria-pressed={scope === 'all'} onClick={() => changeScope('all')} className={adminTabClass(scope === 'all')}>
          All ({rows.length})
        </button>
        <button
          type="button"
          aria-pressed={scope === 'pending'}
          onClick={() => changeScope('pending')}
          className={adminTabClass(scope === 'pending')}
        >
          With pending ({pendingCount})
        </button>
      </div>
    </>
  );

  const showEmpty = !isLoading && !isError && filtered.length === 0;

  return (
    <ReportTablePanel heading={heading} controls={controls} pagination={pagination}>
      {showEmpty ? (
        <EmptyState
          className="h-full justify-center"
          icon={search || scope === 'pending' ? <MagnifyingGlassMinus aria-hidden /> : <Users aria-hidden />}
          title={emptyTitle(search, scope)}
          description={emptyDescription(search, scope)}
        />
      ) : (
        <StaticTable
          stickyHeader
          className={REPORT_TABLE_CLASS}
          minWidth="880px"
          columns={columns}
          rows={pageRows}
          rowKey={(row) => row.advisorId}
          loading={isLoading}
          onRetry={onRetry}
          error={isError ? 'Could not load the advisor breakdown.' : undefined}
        />
      )}
    </ReportTablePanel>
  );
}

function emptyTitle(search: string, scope: Scope): string {
  if (search) return 'No advisors match your search';
  return scope === 'pending' ? 'No advisors with pending requests' : 'No advisor activity yet';
}

function emptyDescription(search: string, scope: Scope): string {
  if (search) return 'Try a different name or email to find an advisor.';
  if (scope === 'pending') return 'All advisor requests for this semester have been handled.';
  return 'Advisor sessions and outreach metrics will appear here once recorded.';
}
