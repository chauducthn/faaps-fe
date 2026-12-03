// Student Management: non-scrolling single-viewport columnar table with auto-fitted server pagination.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle, UsersThree, Warning, WarningOctagon } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { apiMessage } from '@/shared/lib/apiMessage';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { StaticTable } from '@/shared/components/common/table/StaticTable';
import { DataTablePagination } from '@/shared/components/common/data-table/DataTablePagination';
import { AdminStatTile } from '@/modules/management/components/AdminStatTile';
import { useAdviseeStudents } from '../hooks/queries/useAdvisorQueries';
import { advisorService, type AdvisorStudentDetail } from '../services/advisorService';
import type { AcademicStatus, AdviseeStudent } from '../types/advising';
import { Student360Modal } from '../components/Student360Modal';
import { EmailOutreachModal, ScheduleOutreachModal } from '../components/outreach/OutreachActionModals';
import { AdvisorTabBar } from '../components/workspace/AdvisorTabBar';
import { AdvisorSearchField } from '../components/workspace/AdvisorFilters';
import {
  buildAdvisorStudentColumns,
  toOutreachTarget,
  type StudentRowAction,
} from '../components/students/advisorStudentColumns';

type StatusFilter = 'ALL' | AcademicStatus;

const DEFAULT_PAGE_SIZE = 7;
const THEAD_HEIGHT_PX = 38;
const ROW_HEIGHT_PX = 50;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PROBATION', label: 'Probation' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'GRADUATED', label: 'Graduated' },
];

export default function AdvisorOutreach() {
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [actionTarget, setActionTarget] = useState<{ student: AdviseeStudent; type: 'schedule' | 'email' } | null>(null);
  const [profile, setProfile] = useState<AdvisorStudentDetail | null>(null);
  const tableViewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = tableViewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const syncRows = () => {
      if (el.clientHeight <= THEAD_HEIGHT_PX) return;
      const fit = Math.max(4, Math.min(15, Math.floor((el.clientHeight - THEAD_HEIGHT_PX) / ROW_HEIGHT_PX)));
      setPageSize((prev) => (prev === fit ? prev : fit));
    };
    syncRows();
    const observer = new ResizeObserver(syncRows);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const debouncedSearch = useDebounce(search.trim(), 250);
  const query = useAdviseeStudents({
    search: debouncedSearch || undefined,
    status,
    page,
    size: pageSize,
  });
  const allStatsQuery = useAdviseeStudents({ status: 'ALL', page: 0, size: 100 });

  const students = useMemo(() => query.data?.items ?? [], [query.data?.items]);
  const totalRows = query.data?.totalElements ?? students.length;
  const totalPages = Math.max(1, query.data?.totalPages ?? Math.ceil(totalRows / pageSize));
  const firstRow = totalRows === 0 ? 0 : page * pageSize + 1;
  const lastRow = Math.min((page + 1) * pageSize, totalRows);

  useEffect(() => {
    if (page > 0 && page >= totalPages) setPage(totalPages - 1);
  }, [page, totalPages]);

  const counts = useMemo(() => {
    const all = allStatsQuery.data?.items ?? [];
    return {
      total: allStatsQuery.data?.totalElements ?? all.length,
      active: all.filter((s) => s.academicStatus === 'ACTIVE').length,
      probation: all.filter((s) => s.academicStatus === 'PROBATION').length,
      suspended: all.filter((s) => s.academicStatus === 'SUSPENDED').length,
    };
  }, [allStatsQuery.data]);

  const selectStatus = (next: StatusFilter) => {
    setStatus(next);
    setPage(0);
  };

  const handleRowAction = useCallback(async (student: AdviseeStudent, type: StudentRowAction) => {
    if (type !== 'profile') {
      setActionTarget({ student, type });
      return;
    }
    try {
      setProfile(await advisorService.getStudentDetail(student.id));
    } catch (error) {
      toast.error(apiMessage(error));
    }
  }, []);

  const columns = useMemo(() => buildAdvisorStudentColumns((s, type) => void handleRowAction(s, type)), [handleRowAction]);

  return (
    <div className="flex h-full !min-h-0 w-full !flex-1 flex-col gap-3 overflow-hidden">
      <div className="grid shrink-0 grid-cols-2 gap-2.5 lg:grid-cols-4">
        <AdminStatTile
          icon={<UsersThree />} label="Assigned students" value={counts.total} tone="brand"
          isLoading={allStatsQuery.isLoading} active={status === 'ALL'} onClick={() => selectStatus('ALL')}
        />
        <AdminStatTile
          icon={<CheckCircle />} label="Active" value={counts.active} tone="success"
          isLoading={allStatsQuery.isLoading} active={status === 'ACTIVE'} onClick={() => selectStatus('ACTIVE')}
        />
        <AdminStatTile
          icon={<Warning />} label="Probation" value={counts.probation} tone="warning"
          isLoading={allStatsQuery.isLoading} active={status === 'PROBATION'} onClick={() => selectStatus('PROBATION')}
        />
        <AdminStatTile
          icon={<WarningOctagon />} label="Suspended" value={counts.suspended} tone="danger"
          isLoading={allStatsQuery.isLoading} active={status === 'SUSPENDED'} onClick={() => selectStatus('SUSPENDED')}
        />
      </div>

      <section className="admin-fill flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
        <div className="flex shrink-0 flex-col gap-2.5 border-b border-line-soft bg-surface-page/50 px-3 py-2.5 md:flex-row md:items-center md:justify-between">
          <AdvisorTabBar
            ariaLabel="Academic status"
            activeKey={status}
            onChange={(next) => selectStatus(next as StatusFilter)}
            tabs={STATUS_TABS.map((t) => ({ key: t.value, label: t.label, badgeTone: 'slate' as const }))}
          />
          <AdvisorSearchField
            value={search}
            onChange={(next) => { setSearch(next); setPage(0); }}
            placeholder="Name, email or student ID"
            ariaLabel="Search assigned students"
            className="md:w-64"
          />
        </div>

        <div ref={tableViewportRef} className="min-h-0 flex-1 overflow-hidden">
          <StaticTable
            columns={columns}
            rows={students}
            rowKey={(s) => s.id}
            loading={query.isLoading}
            error={query.isError ? 'Could not load assigned students.' : undefined}
            onRetry={() => void query.refetch()}
            emptyTitle="No assigned students found"
            emptyDescription={
              search.trim() || status !== 'ALL'
                ? 'Try adjusting your search or status filter.'
                : 'Students assigned to you will appear here.'
            }
            emptyIcon={<UsersThree className="size-5" aria-hidden />}
            className="!overflow-hidden rounded-none border-0 bg-white shadow-none"
          />
        </div>

        <div className="shrink-0 border-t border-line-soft bg-surface-page/40 px-4 py-2">
          <DataTablePagination
            totalRows={totalRows}
            firstRow={firstRow}
            lastRow={lastRow}
            pageIndex={page}
            pageSize={pageSize}
            totalPages={totalPages}
            pageSizes={[pageSize]}
            showPageSizeSelect={false}
            showPageJump
            canPreviousPage={page > 0}
            canNextPage={page + 1 < totalPages}
            onPageSizeChange={setPageSize}
            onPageIndexChange={setPage}
            onPreviousPage={() => setPage((p) => Math.max(0, p - 1))}
            onNextPage={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          />
        </div>
      </section>

      {actionTarget?.type === 'schedule' && (
        <ScheduleOutreachModal student={toOutreachTarget(actionTarget.student)} onClose={() => setActionTarget(null)} />
      )}
      {actionTarget?.type === 'email' && (
        <EmailOutreachModal student={toOutreachTarget(actionTarget.student)} onClose={() => setActionTarget(null)} />
      )}
      {profile && <Student360Modal detail={profile} onClose={() => setProfile(null)} />}
    </div>
  );
}
