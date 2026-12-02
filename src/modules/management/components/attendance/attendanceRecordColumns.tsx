import { Eye } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { StaticColumn } from '@/shared/components/common/table/StaticTable';
import type { AttendanceRecordItem, AttendanceResult } from '../../types/attendance';

export const ATTENDANCE_RESULT_BADGE: Record<AttendanceResult, { label: string; className: string; bar: string }> = {
  OK: { label: 'Pass', className: 'bg-emerald-50 text-emerald-700', bar: 'bg-emerald-500' },
  WARNING: { label: 'Warning', className: 'bg-amber-50 text-amber-700', bar: 'bg-amber-500' },
  FAIL: { label: 'Fail', className: 'bg-red-50 text-red-600', bar: 'bg-red-500' },
};

export function renderAbsentRate(row: AttendanceRecordItem) {
  const rate = Number(row.absentRate ?? 0);
  const tone = ATTENDANCE_RESULT_BADGE[row.result] ?? ATTENDANCE_RESULT_BADGE.OK;
  return (
    <div className="inline-flex items-center justify-center gap-2">
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-line-soft">
        <div className={cn('h-full rounded-full', tone.bar)} style={{ width: `${Math.min(100, rate)}%` }} />
      </div>
      <span className="w-11 text-right text-xs font-medium tabular-nums text-ink-secondary">{rate.toFixed(1)}%</span>
    </div>
  );
}

export function renderResultBadge(result: AttendanceResult) {
  const badge = ATTENDANCE_RESULT_BADGE[result] ?? ATTENDANCE_RESULT_BADGE.OK;
  return (
    <span className={cn('inline-flex rounded-sm px-2 py-0.5 text-xs font-semibold', badge.className)}>
      {badge.label}
    </span>
  );
}

export function buildAttendanceRecordColumns(
  onViewStudent: (row: AttendanceRecordItem) => void,
): StaticColumn<AttendanceRecordItem>[] {
  return [
    {
      key: 'studentCode',
      header: 'Student ID',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <span className="font-mono text-xs font-semibold text-ink-secondary">{row.studentCode}</span>,
    },
    {
      key: 'studentName',
      header: 'Student name',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <span className="text-[13px] font-medium text-ink-primary">{row.studentName}</span>,
    },
    {
      key: 'major',
      header: 'Major',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) =>
        row.majorCode ? (
          <span className="rounded-sm bg-line-soft px-2 py-0.5 font-mono text-xs font-medium text-ink-secondary">
            {row.majorCode}
          </span>
        ) : (
          <span className="text-ink-subtle">—</span>
        ),
    },
    {
      key: 'cohort',
      header: 'Cohort',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) =>
        row.cohortVersion ? (
          <span className="font-mono text-xs font-medium text-ink-secondary">{row.cohortVersion}</span>
        ) : (
          <span className="text-ink-subtle">—</span>
        ),
    },
    {
      key: 'course',
      header: 'Course',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-ink-secondary" title={row.courseName}>
          {row.courseCode}
        </span>
      ),
    },
    {
      key: 'semester',
      header: 'Semester',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <span className="font-mono text-xs text-ink-secondary">{row.semesterCode}</span>,
    },
    {
      key: 'sessions',
      header: 'Absent / Total',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <span className="font-medium tabular-nums text-ink-primary">
          {row.absentSessions} / {row.totalSessions}
        </span>
      ),
    },
    { key: 'rate', header: 'Absent %', align: 'center', cellClassName: 'whitespace-nowrap', render: renderAbsentRate },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) => renderResultBadge(row.result),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <button
          type="button"
          onClick={() => onViewStudent(row)}
          aria-label={`View attendance for ${row.studentCode}`}
          className={
            'inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-xs ' +
            'font-semibold text-ink-primary transition-colors hover:bg-surface-hover'
          }
        >
          <Eye className="size-3.5 text-ink-muted" aria-hidden />
          Details
        </button>
      ),
    },
  ];
}
