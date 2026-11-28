// Student / Academic Transcript: semester summary as charts (GPA and credits by term).

import { useState, type ReactNode } from 'react';
import { CalendarBlank } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { Progress, TranscriptRow } from '../../academic/services/studentAcademicService';
import { studentSegmentClass, studentSegmentListClass, studentTagClass } from '@/shared/components/learning/studentStyles';
import { SemesterSummaryChart } from './SemesterSummaryChart';
import { SemesterTermGrid } from './SemesterTermGrid';

/** Term ranges for the charts and figures; a range only shows when the student has more terms than it keeps. */
const RANGES = [
  { key: 'all', label: 'All terms', size: null },
  { key: 'last6', label: 'Last 6', size: 6 },
  { key: 'last3', label: 'Last 3', size: 3 },
] as const;
type RangeKey = (typeof RANGES)[number]['key'];

export function SemesterSummary({
  semesters,
  records,
  viewToggle,
}: {
  semesters: Progress['semesters'];
  /** Transcript rows, to list each term's courses under the charts. */
  records?: TranscriptRow[];
  viewToggle?: ReactNode;
}) {
  const [range, setRange] = useState<RangeKey>('all');
  const ranges = RANGES.filter((r) => r.size == null || semesters.length > r.size);
  const size = RANGES.find((r) => r.key === range)?.size ?? null;
  const shown = size != null && semesters.length > size ? semesters.slice(-size) : semesters;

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
        <div className="flex flex-wrap items-center gap-2">
          {ranges.length > 1 && (
            <div className={cn(studentSegmentListClass, 'h-8')} role="group" aria-label="Term range">
              {ranges.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  aria-pressed={range === r.key}
                  onClick={() => setRange(r.key)}
                  className={cn(studentSegmentClass(range === r.key), 'px-2.5 text-xs')}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
          <span
            className={cn(
              studentTagClass,
              'bg-surface-page font-mono text-[11px] text-ink-secondary ring-1 ring-inset ring-line',
            )}
          >
            {shown.length < semesters.length ? `${shown.length} of ` : ''}
            {semesters.length} {semesters.length === 1 ? 'term' : 'terms'}
          </span>
        </div>
      </div>
      {semesters.length > 0 ? (
        // Desktop: no scrolling. The recent-terms row keeps its height and the charts take the rest.
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:overflow-hidden">
          <div className="lg:min-h-0 lg:flex-1">
            <SemesterSummaryChart semesters={shown} />
          </div>
          <div className="shrink-0 border-t border-line-soft p-4">
            <SemesterTermGrid semesters={semesters} records={records} />
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 p-10 text-center">
          <p className="text-sm font-semibold text-ink-primary">No semester results yet</p>
          <p className="text-[13px] text-ink-muted">
            Import your transcript in Curriculum Courses to see your semester breakdown.
          </p>
        </div>
      )}
    </section>
  );
}
