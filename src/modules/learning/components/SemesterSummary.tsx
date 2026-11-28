// Student / Academic Transcript: semester summary table.

import type { ReactNode } from 'react';
import { CalendarBlank } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import { StaticTable, type StaticColumn } from '@/shared/components/common/table/StaticTable';
import type { Progress } from '../../academic/services/studentAcademicService';
import { studentTagClass } from '@/shared/components/learning/studentStyles';

const STANDING_META: Record<string, { label: string; tone: StatusPillTone }> = {
  GOOD: { label: 'Good standing', tone: 'success' },
  GOOD_STANDING: { label: 'Good standing', tone: 'success' },
  DEAN_LIST: { label: 'Dean list', tone: 'warning' },
  WARNING: { label: 'Warning', tone: 'warning' },
  PROBATION: { label: 'Probation', tone: 'danger' },
};

type SemesterRow = Progress['semesters'][number];

export function SemesterSummary({
  semesters,
  viewToggle,
}: {
  semesters: Progress['semesters'];
  viewToggle?: ReactNode;
}) {
  const columns: StaticColumn<SemesterRow>[] = [
    {
      key: 'semester',
      header: 'Semester',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-ink-primary">{row.name || row.code}</span>
      ),
    },
    {
      key: 'enrolled',
      header: 'Enrolled',
      align: 'right',
      render: (row) => <span className="font-mono text-xs tabular-nums text-ink-muted">{row.creditsEnrolled}</span>,
    },
    {
      key: 'earned',
      header: 'Earned',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-ink-primary">{row.creditsEarned}</span>
      ),
    },
    {
      key: 'gpa',
      header: 'Semester GPA',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-ink-primary">
          {row.semesterGpa != null ? row.semesterGpa.toFixed(2) : '—'}
        </span>
      ),
    },
    {
      key: 'cumulative',
      header: 'Cumulative GPA',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-brand-ink">
          {row.cumulativeGpa != null ? row.cumulativeGpa.toFixed(2) : '—'}
        </span>
      ),
    },
    {
      key: 'standing',
      header: 'Standing',
      render: (row) => {
        const meta = STANDING_META[row.standing] ?? { label: row.standing, tone: 'neutral' as StatusPillTone };
        return <StatusPill tone={meta.tone}>{meta.label}</StatusPill>;
      },
    },
  ];

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs max-h-[calc(100vh-140px)] lg:max-h-full">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft px-5 py-3.5">
        {viewToggle ? (
          viewToggle
        ) : (
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
              <CalendarBlank className="size-[18px]" aria-hidden />
            </span>
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Semester Summary</h2>
              <p className="text-xs text-ink-muted">Credits earned, semester GPA, and academic standing.</p>
            </div>
          </div>
        )}
        <span
          className={cn(
            studentTagClass,
            'bg-surface-page font-mono text-[11px] text-ink-secondary ring-1 ring-inset ring-line',
          )}
        >
          {semesters.length} {semesters.length === 1 ? 'term' : 'terms'}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <StaticTable
          columns={columns}
          rows={semesters}
          rowKey={(row) => row.code}
          emptyTitle="No semester results yet"
          emptyDescription="Import your transcript on the right to see your semester breakdown."
        />
      </div>
    </section>
  );
}
