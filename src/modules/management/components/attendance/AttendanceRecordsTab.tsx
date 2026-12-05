import { useMemo, useState } from 'react';
import { ArrowCounterClockwise as RotateCcw, MagnifyingGlass as Search, Trash, Users, X } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { apiErrorMessage } from '../../../../shared/lib/apiError';
import { ConfirmDialog } from '../ConfirmDialog';
import { cn } from '@/shared/lib/utils';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { EmptyState } from '@/shared/components/common/EmptyState';
import { StaticTable } from '@/shared/components/common/table/StaticTable';
import { useAttendanceRecordMutations, useAttendanceRecords } from '../../hooks/queries/useAttendance';
import type { AttendanceRecordItem, AttendanceResult } from '../../types/attendance';
import { Pagination } from '../Pagination';
import { buildAttendanceRecordColumns } from './attendanceRecordColumns';
import { StudentAttendanceDetailModal, type SelectedStudentSummary } from './StudentAttendanceDetailModal';

const PAGE_SIZE = 12;
type ResultFilter = 'ALL' | AttendanceResult;

const RESULT_OPTIONS: { value: ResultFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'FAIL', label: 'Fail' },
  { value: 'WARNING', label: 'Warning' },
  { value: 'OK', label: 'Pass' },
];

/** Inspect recorded attendance per student and course, with filterable status and per-student modal. */
export function AttendanceRecordsTab() {
  const [search, setSearch] = useState('');
  const [semester, setSemester] = useState('');
  const [result, setResult] = useState<ResultFilter>('ALL');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<SelectedStudentSummary | null>(null);

  const { bulkDelete } = useAttendanceRecordMutations();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const debouncedSearch = useDebounce(search.trim(), 250);
  const records = useAttendanceRecords({
    search: debouncedSearch || undefined,
    semester: semester || undefined,
    result: result === 'ALL' ? undefined : result,
    page,
    size: PAGE_SIZE,
  });

  const rows = records.data?.items ?? [];
  const total = records.data?.totalItems ?? 0;
  const semesters = records.data?.semesters ?? [];
  const hasFilters = !!(search || semester || result !== 'ALL');
  // Selection lives on the visible page: ids no longer listed (other page, filter, deleted) drop out.
  const pageIds = rows.map((row) => row.id);
  const picked = pageIds.filter((id) => selectedIds.has(id));
  const pickedSet = new Set(picked);
  const plural = (n: number) => `${n.toLocaleString('en-US')} record${n === 1 ? '' : 's'}`;

  const runBulkDelete = async () => {
    try {
      const deleted = await bulkDelete.mutateAsync(picked);
      toast.success(`Deleted ${plural(deleted)}.`);
      setSelectedIds(new Set());
      setConfirmingDelete(false);
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Could not delete the selected records.'));
    }
  };


  const columns = useMemo(
    () =>
      buildAttendanceRecordColumns((row: AttendanceRecordItem) =>
        setSelected({
          studentId: row.studentId,
          studentCode: row.studentCode,
          studentName: row.studentName,
          studentEmail: row.studentEmail,
          majorCode: row.majorCode,
          cohortVersion: row.cohortVersion,
        }),
      ),
    [],
  );

  return (
    <section
      aria-labelledby="student-attendance-records"
      className="admin-fill overflow-hidden rounded-lg border border-line/80 bg-white shadow-2xs"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <h2 id="student-attendance-records" className="text-sm font-semibold tracking-tight text-ink-primary">
            Student attendance
          </h2>
          <p className="text-xs tabular-nums text-ink-muted">
            {total} {total === 1 ? 'record' : 'records'}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto lg:flex-nowrap">
          <div className="relative min-w-0 flex-1 sm:w-60 sm:flex-initial">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search student ID, name, or course..."
              aria-label="Search student attendance"
              className={
                'h-9 w-full rounded-md border border-line bg-white pl-9 pr-7 text-[13px] text-ink-primary ' +
                'placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15'
              }
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(0);
                }}
                aria-label="Clear student search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-subtle hover:text-ink-muted"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <select
            aria-label="Filter by semester"
            value={semester}
            onChange={(e) => {
              setSemester(e.target.value);
              setPage(0);
            }}
            className={
              'h-9 rounded-md border border-line bg-white px-2.5 text-[13px] text-ink-secondary ' +
              'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15'
            }
          >
            <option value="">All semesters</option>
            {semesters.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Filter by attendance status"
            className="inline-flex h-9 items-center rounded-md border border-line bg-surface-page p-0.5"
          >
            {RESULT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setResult(opt.value);
                  setPage(0);
                }}
                className={cn(
                  'h-7 rounded-sm px-2.5 text-xs font-medium transition-colors',
                  result === opt.value
                    ? 'bg-white font-semibold text-brand-ink shadow-2xs'
                    : 'text-ink-muted hover:text-ink-primary',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!hasFilters}
            onClick={() => {
              setSearch('');
              setSemester('');
              setResult('ALL');
              setPage(0);
            }}
            className={
              'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-line bg-white px-3 ' +
              'text-[13px] font-medium text-ink-muted transition-colors hover:border-brand hover:text-brand-ink ' +
              'disabled:cursor-default disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink-muted'
            }
          >
            <RotateCcw className="size-3.5" /> Reset
          </button>
        </div>
      </div>

      {picked.length > 0 && (
        <div className="flex shrink-0 items-center gap-2 border-b border-line-soft bg-brand-soft/30 px-4 py-2">
          <span className="text-xs font-semibold text-brand-ink">{picked.length} selected</span>
          <button
            type="button"
            onClick={() => setSelectedIds(new Set())}
            className="h-7 rounded-md px-2 text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className={
              'ml-auto inline-flex h-7 items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 text-xs ' +
              'font-semibold text-red-600 transition-colors hover:bg-red-100'
            }
          >
            <Trash className="size-3.5" aria-hidden /> Delete selected
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col">
        {!records.isLoading && !records.isError && rows.length === 0 ? (
          <EmptyState
            className="h-full justify-center"
            icon={<Users aria-hidden />}
            title={hasFilters ? 'No matching attendance records' : 'No student attendance recorded yet'}
            description={
              hasFilters
                ? 'Try clearing a filter or searching with a different student ID or course code.'
                : 'Import an attendance file in the Import tab to view student-level records here.'
            }
          />
        ) : (
          <StaticTable
            stickyHeader
            className="min-h-0 flex-1 overflow-auto"
            columns={columns}
            rows={rows}
            rowKey={(row) => row.id}
            selection={{
              selectedIds: pickedSet,
              allSelected: rows.length > 0 && picked.length === rows.length,
              someSelected: picked.length > 0 && picked.length < rows.length,
              onToggleAll: (checked) => setSelectedIds(checked ? new Set(pageIds) : new Set()),
              onToggleOne: (id, checked) =>
                setSelectedIds((prev) => {
                  const next = new Set(prev);
                  if (checked) next.add(id);
                  else next.delete(id);
                  return next;
                }),
              label: (row) => `${row.studentCode} ${row.courseCode} ${row.semesterCode}`,
            }}
            loading={records.isLoading}
            error={records.isError ? 'Could not load student attendance records.' : undefined}
            onRetry={() => records.refetch()}
            minWidth="920px"
          />
        )}
      </div>

      <Pagination page={page} pageSize={PAGE_SIZE} total={total} noun="records" onChange={setPage} />

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete selected attendance records?"
        destructive
        isLoading={bulkDelete.isPending}
        message={`Delete ${plural(picked.length)} of student attendance?`}
        targetHeading="Records"
        targetLabel={plural(picked.length)}
        note="The records are removed from student attendance. The imports they came from stay in the history."
        confirmLabel={`Delete ${plural(picked.length)}`}
        onCancel={() => {
          if (!bulkDelete.isPending) setConfirmingDelete(false);
        }}
        onConfirm={() => void runBulkDelete()}
      />

      <StudentAttendanceDetailModal student={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
