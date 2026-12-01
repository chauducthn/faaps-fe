// src/modules/advising/components/student360/StudentTranscriptTab.tsx
// The "Transcript" tab of the Student 360 profile: searchable, semester-filtered, paginated table.

import { useMemo, useState } from 'react';
import { StaticTable, type StaticColumn } from '@/shared/components/common/table/StaticTable';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import { FilterDropdown, type FilterOption } from '@/modules/learning/components/curriculum/FilterDropdown';
import { Pagination } from '@/modules/management/components/Pagination';
import { AdvisorSearchField } from '../workspace/AdvisorFilters';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';

const PAGE_SIZE = 7;

function statusTone(status?: string | null): StatusPillTone {
  const s = (status ?? '').toUpperCase();
  if (s === 'PASSED' || s === 'COMPLETED') return 'success';
  if (s === 'FAILED' || s === 'NOT_PASSED') return 'danger';
  if (s === 'IN_PROGRESS' || s === 'STUDYING' || s === 'PENDING') return 'warning';
  return 'neutral';
}

function scoreColor(score?: number | null): string {
  if (typeof score !== 'number' || !Number.isFinite(score)) return 'text-ink-subtle';
  if (score >= 8) return 'text-emerald-600';
  if (score >= 5) return 'text-amber-600';
  return 'text-red-600';
}

interface Props {
  /** The backend may omit the field entirely — the tab must never crash on it. */
  transcript?: TranscriptRow[] | null;
}

export default function StudentTranscriptTab({ transcript }: Props) {
  const allRows = transcript ?? [];
  const [search, setSearch] = useState('');
  const [semester, setSemester] = useState('ALL');
  const [page, setPage] = useState(0);

  const semesterOptions = useMemo<FilterOption<string>[]>(() => {
    const counts = new Map<string, number>();
    for (const row of allRows) {
      const code = row.semesterCode?.trim();
      if (!code) continue;
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    return [
      { key: 'ALL', label: 'All semesters', count: allRows.length },
      ...[...counts.entries()].map(([code, count]) => ({ key: code, label: code, count })),
    ];
  }, [allRows]);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return allRows.filter((row) => {
      if (semester !== 'ALL' && row.semesterCode !== semester) return false;
      if (!keyword) return true;
      return (
        (row.courseCode ?? '').toLowerCase().includes(keyword) ||
        (row.courseName ?? '').toLowerCase().includes(keyword)
      );
    });
  }, [allRows, semester, search]);

  const pagedRows = useMemo(
    () => filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE),
    [filtered, page],
  );

  const columns: StaticColumn<TranscriptRow>[] = [
    {
      key: 'course',
      header: 'Course',
      render: (row) => (
        <>
          <strong className="font-mono text-brand-ink">{row.courseCode}</strong>
          <span className="block truncate text-xs text-ink-muted">{row.courseName}</span>
        </>
      ),
    },
    {
      key: 'semester',
      header: 'Semester',
      render: (row) => (
        <span className="inline-flex rounded-sm bg-surface-page px-2 py-0.5 font-mono text-[11px] font-medium text-ink-secondary ring-1 ring-inset ring-line">
          {row.semesterCode || '—'}
        </span>
      ),
    },
    {
      key: 'score',
      header: 'Score',
      align: 'center',
      render: (row) => (
        <span className={`font-semibold tabular-nums ${scoreColor(row.finalScore)}`}>
          {row.finalScore ?? '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (row) => <StatusPill tone={statusTone(row.status)}>{row.status || '—'}</StatusPill>,
    },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line-soft bg-surface-page/50 px-4 py-2">
        <AdvisorSearchField
          value={search}
          onChange={(next) => {
            setSearch(next);
            setPage(0);
          }}
          placeholder="Search course code or name..."
          ariaLabel="Search transcript courses"
          className="min-w-[180px] flex-1"
        />
        <FilterDropdown
          label="Filter semester"
          value={semester}
          onChange={(next) => {
            setSemester(next);
            setPage(0);
          }}
          options={semesterOptions}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <StaticTable
          columns={columns}
          rows={pagedRows}
          rowKey={(row) => row.id}
          className="[&_tbody_td]:py-2"
          emptyTitle={search || semester !== 'ALL' ? 'No matching courses.' : 'No transcript records.'}
          emptyDescription={
            search || semester !== 'ALL'
              ? 'Try clearing the search or picking another semester.'
              : 'The student has no imported or recorded results yet.'
          }
        />
      </div>

      <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} noun="courses" onChange={setPage} />
    </div>
  );
}
