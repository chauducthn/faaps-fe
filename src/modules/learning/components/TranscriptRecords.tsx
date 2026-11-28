// Student / Academic Transcript: searchable, filterable course grade records.

import { useMemo, useState, type ReactNode } from 'react';
import { CaretDown, FileText, MagnifyingGlass, X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import { StaticTable, type StaticColumn } from '@/shared/components/common/table/StaticTable';
import type { TranscriptRow } from '../../academic/services/studentAcademicService';
import { studentSegmentClass, studentSegmentListClass, studentTagClass } from '@/shared/components/learning/studentStyles';

const STATUS_STYLES: Record<string, { label: string; tone: StatusPillTone }> = {
  PASSED: { label: 'Passed', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'danger' },
  IN_PROGRESS: { label: 'Studying', tone: 'brand' },
  NOT_TAKEN: { label: 'Not taken', tone: 'neutral' },
  WITHDRAWN: { label: 'Withdrawn', tone: 'neutral' },
  EXEMPTED: { label: 'Exempted', tone: 'neutral' },
};

const SEASON_ORDER: Record<string, number> = { SP: 0, SU: 1, FA: 2 };

/**
 * Chronological sort key of a term: real terms (SP/SU/FA + year) by year then season; curriculum
 * placeholders of courses not taken yet ("Prep", "Sem 3") come after every real term, in curriculum order.
 */
export function termSortKey(code: string): number {
  const c = code.trim().toUpperCase();
  const real = /^(SP|SU|FA)(\d{4})$/.exec(c);
  if (real) return Number(real[2]) * 3 + SEASON_ORDER[real[1]];
  const sem = /^SEM\s*(\d+)$/.exec(c);
  if (sem) return 1_000_000 + Number(sem[1]);
  if (c === 'PREP') return 1_000_000;
  return 2_000_000;
}

function compareRows(a: TranscriptRow, b: TranscriptRow): number {
  return (
    termSortKey(a.semesterCode) - termSortKey(b.semesterCode) ||
    a.attemptNumber - b.attemptNumber ||
    a.courseCode.localeCompare(b.courseCode)
  );
}

export function TranscriptStatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? { label: status, tone: 'neutral' as StatusPillTone };
  return <StatusPill tone={style.tone}>{style.label}</StatusPill>;
}

export function TranscriptRecords({
  rows, isLoading, isError, onRetry, viewToggle,
}: {
  rows: TranscriptRow[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  viewToggle?: ReactNode;
}) {
  const [semester, setSemester] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const semesters = useMemo(() => {
    const seen = new Map<string, string>();
    for (const row of rows ?? []) {
      if (!seen.has(row.semesterCode)) seen.set(row.semesterCode, row.semesterName || row.semesterCode);
    }
    return [...seen.entries()].sort((a, b) => termSortKey(a[0]) - termSortKey(b[0]));
  }, [rows]);

  const counts = useMemo(() => {
    const c = { ALL: 0, PASSED: 0, FAILED: 0, IN_PROGRESS: 0, NOT_TAKEN: 0, EXEMPTED: 0 };
    for (const r of rows ?? []) {
      c.ALL += 1;
      if (r.status in c) c[r.status as keyof typeof c] += 1;
    }
    return c;
  }, [rows]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rows ?? []).filter((row) => {
      if (semester && row.semesterCode !== semester) return false;
      if (statusFilter !== 'ALL' && row.status !== statusFilter) return false;
      if (q && !row.courseCode.toLowerCase().includes(q) && !row.courseName.toLowerCase().includes(q)) return false;
      return true;
    }).sort(compareRows);
  }, [rows, semester, statusFilter, search]);

  const columns: StaticColumn<TranscriptRow>[] = [
    {
      key: 'course',
      header: 'Course',
      render: (row) => (
        <div className="min-w-0">
          <span className="font-mono text-xs font-semibold text-ink-primary">{row.courseCode}</span>
          <span className="ml-1.5 text-xs text-ink-muted">{row.courseName}</span>
        </div>
      ),
    },
    {
      key: 'semester',
      header: 'Semester',
      render: (row) => (
        <span className={cn(studentTagClass, 'bg-surface-page font-mono text-[11px] text-ink-secondary ring-1 ring-inset ring-line')}>
          {row.semesterCode || row.semesterName}
        </span>
      ),
    },
    {
      key: 'credits',
      header: 'Credits',
      align: 'right',
      render: (row) => <span className="font-mono text-xs tabular-nums text-ink-secondary">{row.credits}</span>,
    },
    {
      key: 'score',
      header: 'Score',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-ink-primary">
          {row.finalScore != null ? row.finalScore.toFixed(1) : row.status === 'PASSED' ? 'Pass/Fail' : '—'}
        </span>
      ),
    },
    {
      key: 'attempt',
      header: 'Try',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-ink-subtle">
          {row.attemptNumber > 0 ? `#${row.attemptNumber}` : '—'}
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: (row) => <TranscriptStatusBadge status={row.status} /> },
  ];

  const chips = [
    { key: 'ALL', label: 'All', count: counts.ALL },
    { key: 'PASSED', label: 'Passed', count: counts.PASSED },
    { key: 'FAILED', label: 'Failed', count: counts.FAILED },
    { key: 'IN_PROGRESS', label: 'Studying', count: counts.IN_PROGRESS },
    { key: 'NOT_TAKEN', label: 'Not taken', count: counts.NOT_TAKEN },
    { key: 'EXEMPTED', label: 'Exempted', count: counts.EXEMPTED },
  ].filter((c) => c.key === 'ALL' || c.count > 0);

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs max-h-[calc(100vh-140px)] lg:max-h-full">
      <div className="shrink-0 border-b border-line-soft px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {viewToggle ? (
            <div className="flex flex-wrap items-center gap-2.5">
              {viewToggle}
              <span className="text-xs tabular-nums text-ink-muted">
                {rows ? `${visible.length} of ${rows.length}` : ''}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
                <FileText className="size-[18px]" aria-hidden />
              </span>
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Course Records</h2>
                <p className="text-xs text-ink-muted">
                  {rows ? `${visible.length} of ${rows.length} record(s)` : 'Your grades by course'}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {chips.length > 2 && (
              <div className={cn(studentSegmentListClass, 'h-8')} role="group" aria-label="Filter by status">
                {chips.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={statusFilter === c.key}
                    onClick={() => setStatusFilter(c.key)}
                    className={cn(studentSegmentClass(statusFilter === c.key), 'gap-1 px-2.5 text-xs')}
                  >
                    {c.label}
                    <span className="tabular-nums text-ink-subtle">{c.count}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="relative w-44">
              <MagnifyingGlass
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-subtle"
                aria-hidden
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search course..."
                className="h-8 w-full rounded-md border border-line bg-white pr-7 pl-8 text-xs text-ink-primary placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/50 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-ink-subtle transition-colors hover:text-ink-secondary"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              )}
            </div>

            <div className="relative">
              <select
                aria-label="Filter by semester"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                disabled={semesters.length === 0}
                className="h-8 appearance-none rounded-md border border-line bg-white pl-2.5 pr-8 text-xs font-medium text-ink-secondary outline-none transition-colors hover:border-ink-subtle/50 focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:opacity-60"
              >
                <option value="">All semesters</option>
                {semesters.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
              <CaretDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
            </div>
          </div>
        </div>

      </div>

      {/* The table box itself scrolls (it already owns overflow-x), so its sticky header stays in view. */}
      <div className="flex min-h-0 flex-1 flex-col">
        <StaticTable
          className="min-h-0 flex-1 overflow-y-auto"
          stickyHeader
          columns={columns}
          rows={visible}
          rowKey={(row) => row.id}
          loading={isLoading}
          error={isError ? 'Unable to load your transcript' : undefined}
          onRetry={onRetry}
          emptyTitle={rows?.length ? 'No records match your filters.' : 'No transcript records yet.'}
          emptyDescription={rows?.length ? undefined : 'Import your transcript in Curriculum Courses to see your course records.'}
        />
      </div>
    </section>
  );
}
