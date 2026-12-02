import { useMemo, useState } from 'react';
import { ArrowCounterClockwise as RotateCcw, MagnifyingGlass as Search, Users, X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { EmptyState } from '@/shared/components/common/EmptyState';
import { StaticTable } from '@/shared/components/common/table/StaticTable';
import { useAttendanceRecords } from '../../hooks/queries/useAttendance';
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
            loading={records.isLoading}
            error={records.isError ? 'Could not load student attendance records.' : undefined}
            onRetry={() => records.refetch()}
            minWidth="920px"
          />
        )}
      </div>

      <Pagination page={page} pageSize={PAGE_SIZE} total={total} noun="records" onChange={setPage} />

      <StudentAttendanceDetailModal student={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
