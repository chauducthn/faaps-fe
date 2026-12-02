import { cn } from '@/shared/lib/utils';
import { StaticTable, type StaticColumn } from '@/shared/components/common/table/StaticTable';
import type { AttendanceImportRow, AttendanceResult } from '../../types/attendance';

export function downloadAttendanceCsv(name: string, text: string) {
  const url = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const RESULT_STYLE: Record<AttendanceResult, { label: string; className: string }> = {
  OK: { label: 'OK', className: 'bg-emerald-50 text-emerald-700' },
  WARNING: { label: 'Warning', className: 'bg-amber-50 text-amber-700' },
  FAIL: { label: 'Attendance fail', className: 'bg-red-50 text-red-600' },
};

export function ImportSummaryChip({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <span className={cn('rounded-sm bg-line-soft px-2.5 py-0.5 text-xs font-semibold tabular-nums text-ink-muted', className)}>
      {label}: {value}
    </span>
  );
}

export function AttendanceImportPreviewTable({ rows }: { rows: AttendanceImportRow[] }) {
  const columns: StaticColumn<AttendanceImportRow>[] = [
    {
      key: 'line',
      header: 'Line',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <span className="tabular-nums text-ink-muted">{row.lineNumber}</span>,
    },
    {
      key: 'student',
      header: 'Student ID',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <span className="font-mono text-xs font-semibold text-ink-secondary">{row.studentCode || '—'}</span>,
    },
    {
      key: 'semester',
      header: 'Semester',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <span className="font-mono text-xs text-ink-secondary">{row.semesterCode || '—'}</span>,
    },
    {
      key: 'course',
      header: 'Course',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <span className="font-mono text-xs font-semibold text-ink-secondary">{row.courseCode || '—'}</span>,
    },
    {
      key: 'absent',
      header: 'Absent / total',
      align: 'center',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <span className="font-medium tabular-nums text-ink-primary">
          {row.absentSessions ?? '—'} / {row.totalSessions ?? '—'}
        </span>
      ),
    },
    {
      key: 'result',
      header: 'Result',
      align: 'center',
      render: (row) => {
        if (row.error) {
          return <span className="text-xs font-medium text-red-600">{row.error}</span>;
        }
        if (!row.result) return null;
        return (
          <span className={cn('inline-flex rounded-sm px-2 py-0.5 text-xs font-semibold', RESULT_STYLE[row.result].className)}>
            {RESULT_STYLE[row.result].label}
          </span>
        );
      },
    },
  ];

  return (
    <div className="max-h-[420px] overflow-auto rounded-lg border border-line">
      <StaticTable
        columns={columns}
        rows={rows}
        rowKey={(row) => String(row.lineNumber)}
        stickyHeader
        minWidth="720px"
        emptyTitle="No rows to preview"
        emptyDescription="The imported file did not contain any attendance row."
      />
    </div>
  );
}
