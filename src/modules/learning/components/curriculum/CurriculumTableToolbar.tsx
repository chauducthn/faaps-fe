// Course table status filter, a dropdown to the right of the search in the card header. Draft and reset
// actions live in the ↺ menu beside the term strip.
import { FilterDropdown } from './FilterDropdown';
import type { CourseStatusKind } from './curriculumCourseHelpers';

export type StatusFilter = 'ALL' | CourseStatusKind;

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PASSED', label: 'Passed' },
  { key: 'IN_PROGRESS', label: 'Studying' },
  { key: 'FAILED', label: 'Failed' },
  { key: 'NOT_TAKEN', label: 'Remaining' },
];

/** Every status is always listed so the menu never changes shape; an empty one is disabled. */
export function StatusFilterMenu({
  counts,
  statusFilter,
  onStatusFilterChange,
}: {
  counts: Record<StatusFilter, number>;
  statusFilter: StatusFilter;
  onStatusFilterChange: (next: StatusFilter) => void;
}) {
  return (
    <FilterDropdown
      label="Filter by status"
      value={statusFilter}
      onChange={onStatusFilterChange}
      options={FILTERS.map((f) => ({
        key: f.key,
        label: f.label,
        count: counts[f.key],
        disabled: f.key !== 'ALL' && counts[f.key] === 0,
      }))}
    />
  );
}
