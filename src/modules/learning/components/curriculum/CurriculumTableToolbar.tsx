// Course table status filter, shown in the card header beside the search. Draft and reset actions live in the
// ↺ menu beside the term strip.
import { cn } from '@/shared/lib/utils';
import { studentSegmentClass, studentSegmentListClass } from '@/shared/components/learning/studentStyles';
import type { CourseStatusKind } from './curriculumCourseHelpers';

export type StatusFilter = 'ALL' | CourseStatusKind;

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PASSED', label: 'Passed' },
  { key: 'IN_PROGRESS', label: 'Studying' },
  { key: 'FAILED', label: 'Failed' },
  { key: 'NOT_TAKEN', label: 'Remaining' },
];

/** Every status is always listed so the control never changes shape; an empty one is disabled. */
export function StatusFilterChips({
  counts,
  statusFilter,
  onStatusFilterChange,
}: {
  counts: Record<StatusFilter, number>;
  statusFilter: StatusFilter;
  onStatusFilterChange: (next: StatusFilter) => void;
}) {
  return (
    <div className={cn(studentSegmentListClass, 'h-8')} role="group" aria-label="Filter by status">
      {FILTERS.map((f) => {
        const empty = f.key !== 'ALL' && counts[f.key] === 0;
        return (
          <button
            key={f.key}
            type="button"
            aria-pressed={statusFilter === f.key}
            disabled={empty}
            onClick={() => onStatusFilterChange(f.key)}
            className={cn(
              studentSegmentClass(statusFilter === f.key),
              'gap-1 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-ink-muted',
            )}
          >
            {f.label}
            <span className="tabular-nums text-ink-subtle">{counts[f.key]}</span>
          </button>
        );
      })}
    </div>
  );
}
