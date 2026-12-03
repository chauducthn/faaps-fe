// Student Management: non-scrolling single-viewport columnar table with multi-criteria filters.

import { useCallback, useMemo, useState } from 'react';
import { CheckCircle, UsersThree, Warning, WarningOctagon } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { apiMessage } from '@/shared/lib/apiMessage';
import { StaticTable } from '@/shared/components/common/table/StaticTable';
import { DataTablePagination } from '@/shared/components/common/data-table/DataTablePagination';
import { AdminStatTile } from '@/modules/management/components/AdminStatTile';
import { advisorService, type AdvisorStudentDetail } from '../services/advisorService';
import type { AdviseeStudent } from '../types/advising';
import { Student360Modal } from '../components/Student360Modal';
import { EmailOutreachModal, ScheduleOutreachModal } from '../components/outreach/OutreachActionModals';
import { AdvisorTabBar } from '../components/workspace/AdvisorTabBar';
import { AdvisorStudentFilterBar } from '../components/students/AdvisorStudentFilterBar';
import {
  buildAdvisorStudentColumns,
  toOutreachTarget,
  type StudentRowAction,
} from '../components/students/advisorStudentColumns';
import { useAdvisorStudentsTable, type StudentStatusFilter } from '../hooks/useAdvisorStudentsTable';

const STATUS_TABS: { value: StudentStatusFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PROBATION', label: 'Probation' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'GRADUATED', label: 'Graduated' },
];

export default function AdvisorOutreach() {
  const tbl = useAdvisorStudentsTable();
  const [actionTarget, setActionTarget] = useState<{ student: AdviseeStudent; type: 'schedule' | 'email' } | null>(null);
  const [profile, setProfile] = useState<AdvisorStudentDetail | null>(null);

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

  const columns = useMemo(
    () => buildAdvisorStudentColumns((s, type) => void handleRowAction(s, type)),
    [handleRowAction],
  );

  return (
    <div className="flex h-full !min-h-0 w-full !flex-1 flex-col gap-3 overflow-hidden">
      <AdvisorTabBar
        ariaLabel="Academic status"
        activeKey={tbl.status}
        onChange={(next) => tbl.selectStatus(next as StudentStatusFilter)}
        tabs={STATUS_TABS.map((t) => ({ key: t.value, label: t.label, badgeTone: 'slate' as const }))}
      />

      <div className="grid shrink-0 grid-cols-2 gap-2.5 lg:grid-cols-4">
        <AdminStatTile
          icon={<UsersThree />} label="Assigned students" value={tbl.counts.total} tone="brand"
          isLoading={tbl.allStatsQuery.isLoading} active={tbl.status === 'ALL'} onClick={() => tbl.selectStatus('ALL')}
        />
        <AdminStatTile
          icon={<CheckCircle />} label="Active" value={tbl.counts.active} tone="success"
          isLoading={tbl.allStatsQuery.isLoading} active={tbl.status === 'ACTIVE'} onClick={() => tbl.selectStatus('ACTIVE')}
        />
        <AdminStatTile
          icon={<Warning />} label="Probation" value={tbl.counts.probation} tone="warning"
          isLoading={tbl.allStatsQuery.isLoading} active={tbl.status === 'PROBATION'} onClick={() => tbl.selectStatus('PROBATION')}
        />
        <AdminStatTile
          icon={<WarningOctagon />} label="Suspended" value={tbl.counts.suspended} tone="danger"
          isLoading={tbl.allStatsQuery.isLoading} active={tbl.status === 'SUSPENDED'} onClick={() => tbl.selectStatus('SUSPENDED')}
        />
      </div>

      <section className="admin-fill flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
        <AdvisorStudentFilterBar
          search={tbl.search}
          major={tbl.major}
          cohort={tbl.activeCohort}
          semester={tbl.semester}
          gpaBand={tbl.gpaBand}
          options={tbl.filterOptions}
          hasActiveFilters={tbl.hasActiveFilters}
          onSearchChange={tbl.onSearchChange}
          onMajorChange={tbl.onMajorChange}
          onCohortChange={tbl.onCohortChange}
          onSemesterChange={tbl.onSemesterChange}
          onGpaBandChange={tbl.onGpaBandChange}
          onReset={tbl.resetFilters}
        />

        <div ref={tbl.tableViewportRef} className="min-h-0 flex-1 overflow-hidden">
          <StaticTable
            columns={columns}
            rows={tbl.students}
            rowKey={(s) => s.id}
            loading={tbl.query.isLoading}
            error={tbl.query.isError ? 'Could not load assigned students.' : undefined}
            onRetry={() => void tbl.query.refetch()}
            emptyTitle="No assigned students found"
            emptyDescription={
              tbl.hasActiveFilters
                ? 'Try adjusting your search or table filters, or click Reset.'
                : 'Students assigned to you will appear here.'
            }
            emptyIcon={<UsersThree className="size-5" aria-hidden />}
            className="!overflow-hidden rounded-none border-0 bg-white shadow-none"
          />
        </div>

        <div className="shrink-0 border-t border-line-soft bg-surface-page/40 px-4 py-2">
          <DataTablePagination
            totalRows={tbl.totalRows}
            firstRow={tbl.firstRow}
            lastRow={tbl.lastRow}
            pageIndex={tbl.page}
            pageSize={tbl.pageSize}
            totalPages={tbl.totalPages}
            pageSizes={[tbl.pageSize]}
            showPageSizeSelect={false}
            showPageJump
            canPreviousPage={tbl.page > 0}
            canNextPage={tbl.page + 1 < tbl.totalPages}
            onPageSizeChange={tbl.setPageSize}
            onPageIndexChange={tbl.setPage}
            onPreviousPage={() => tbl.setPage((p) => Math.max(0, p - 1))}
            onNextPage={() => tbl.setPage((p) => Math.min(tbl.totalPages - 1, p + 1))}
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
