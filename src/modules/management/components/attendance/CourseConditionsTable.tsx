import { MagnifyingGlassMinus, SlidersHorizontal } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { EmptyState } from '@/shared/components/common/EmptyState';
import { StaticTable, type StaticColumn } from '@/shared/components/common/table/StaticTable';
import { maxAbsentSessions, type AttendanceRule } from '../../types/attendance';

export interface CourseAttendanceRow {
  id: string;
  code: string;
  name: string;
  rule: AttendanceRule;
  custom: boolean;
}

interface Props {
  rows: CourseAttendanceRow[];
  loading: boolean;
  isError: boolean;
  customOnly: boolean;
  isRemoving: boolean;
  onRetry: () => void;
  onEdit: (row: CourseAttendanceRow) => void;
  onReset: (row: CourseAttendanceRow) => void;
  selection?: {
    selectedIds: Set<string>;
    allSelected: boolean;
    someSelected: boolean;
    onToggleAll: (checked: boolean) => void;
    onToggleOne: (id: string, checked: boolean) => void;
    label: (row: CourseAttendanceRow) => string;
  };
}

export function CourseConditionsTable({
  rows,
  loading,
  isError,
  customOnly,
  isRemoving,
  onRetry,
 onEdit,
  onReset,
  selection,
}: Props) {
  const columns: StaticColumn<CourseAttendanceRow>[] = [
    {
      key: 'code',
      header: 'Code',
      headerClassName: 'w-28',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <span className="font-mono text-xs font-semibold text-ink-secondary">{row.code}</span>,
    },
    {
      key: 'name',
      header: 'Course name',
      render: (row) =>
        row.name ? (
          <span className="block text-[13px] font-medium text-ink-primary" title={row.name}>
            {row.name}
          </span>
        ) : (
          <span className="text-ink-subtle">—</span>
        ),
    },
    {
      key: 'sessions',
      header: 'Sessions',
      align: 'center',
      headerClassName: 'w-24',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <span className="tabular-nums">{row.rule.totalSessions}</span>,
    },
    {
      key: 'minAttendance',
      header: 'Min attendance',
      align: 'center',
      headerClassName: 'w-32',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <span className="tabular-nums">{row.rule.minAttendancePercent}%</span>,
    },
    {
      key: 'maxAbsent',
      header: 'Max absent',
      align: 'center',
      headerClassName: 'w-28',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <span className="font-semibold tabular-nums">{maxAbsentSessions(row.rule)}</span>,
    },
    {
      key: 'warnAt',
      header: 'Warn at',
      align: 'center',
      headerClassName: 'w-24',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <span className="tabular-nums text-amber-700">{row.rule.warnAbsentSessions}</span>,
    },
    {
      key: 'source',
      header: 'Source',
      align: 'center',
      headerClassName: 'w-24',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <span
          className={cn(
            'inline-flex rounded-sm px-2 py-0.5 text-xs font-semibold',
            row.custom ? 'bg-brand-soft text-brand-ink' : 'bg-line-soft text-ink-muted',
          )}
        >
          {row.custom ? 'Custom' : 'Default'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <div className="inline-flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(row)}
            aria-label={`Edit ${row.code}`}
            className="rounded-md border border-line px-3 py-1 text-[13px] font-semibold text-ink-primary hover:bg-surface-hover"
          >
            Edit
          </button>
          {row.custom && (
            <button
              type="button"
              onClick={() => onReset(row)}
              disabled={isRemoving}
              aria-label={`Use default for ${row.code}`}
              className="rounded-md px-3 py-1 text-[13px] font-semibold text-ink-muted hover:bg-surface-hover disabled:opacity-50"
            >
              Use default
            </button>
          )}
        </div>
      ),
    },
  ];

  const showError = isError && !customOnly;

  if (!loading && !showError && rows.length === 0) {
    return (
      <EmptyState
        className="h-full justify-center"
        icon={customOnly ? <SlidersHorizontal aria-hidden /> : <MagnifyingGlassMinus aria-hidden />}
        title={customOnly ? 'No custom course conditions yet' : 'No courses match your search'}
        description={
          customOnly
            ? 'Edit any course rule to override the default attendance policy.'
            : 'Try a different keyword or clear the search filter.'
        }
      />
    );
  }

  return (
    <StaticTable
      stickyHeader
      className="min-h-0 flex-1 overflow-auto"
      columns={columns}
      rows={rows}
      rowKey={(row) => row.id}
      selection={selection}
      loading={loading}
      error={showError ? 'Could not load the courses.' : undefined}
      onRetry={onRetry}
      minWidth="760px"
      emptyTitle={customOnly ? 'No course has its own condition yet.' : 'No courses match your search.'}
    />
  );
}
