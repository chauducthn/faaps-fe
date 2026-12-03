import { useState } from 'react';
import { DownloadSimple as Download, FileXls as FileSpreadsheet } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { apiErrorMessage } from '@/shared/lib/apiError';
import { StaticTable, type StaticColumn } from '@/shared/components/common/table/StaticTable';
import { Pagination } from '../Pagination';
import { IMPORT_PAGE_SIZE, useAttendanceImportRows } from '../../hooks/queries/useAttendance';
import { attendanceService } from '../../services/attendance.service';
import type {
  AttendanceImportFilter,
  AttendanceImportPreview,
  AttendanceImportRow,
  AttendanceResult,
} from '../../types/attendance';

export function downloadAttendanceCsv(name: string, text: string) {
  downloadFile(name, new Blob(['﻿', text], { type: 'text/csv;charset=utf-8' }));
}

function downloadFile(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const formatCount = (n: number) => n.toLocaleString('en-US');

const RESULT_STYLE: Record<AttendanceResult, { label: string; className: string }> = {
  OK: { label: 'OK', className: 'bg-emerald-50 text-emerald-700' },
  WARNING: { label: 'Warning', className: 'bg-amber-50 text-amber-700' },
  FAIL: { label: 'Attendance fail', className: 'bg-red-50 text-red-600' },
};

const DOT: Record<AttendanceImportFilter, string> = {
  ALL: 'bg-ink-subtle',
  ERROR: 'bg-red-500',
  OK: 'bg-emerald-500',
  WARNING: 'bg-amber-500',
  FAIL: 'bg-red-600',
};

const CELL = 'whitespace-nowrap py-1.5';

const columns: StaticColumn<AttendanceImportRow>[] = [
  {
    key: 'line',
    header: 'Line',
    cellClassName: CELL,
    render: (row) => <span className="tabular-nums text-ink-subtle">{row.lineNumber}</span>,
  },
  {
    key: 'student',
    header: 'Student ID',
    cellClassName: CELL,
    render: (row) => <span className="font-mono text-xs font-semibold text-ink-primary">{row.studentCode || '—'}</span>,
  },
  {
    key: 'semester',
    header: 'Semester',
    cellClassName: CELL,
    render: (row) => <span className="font-mono text-xs text-ink-secondary">{row.semesterCode || '—'}</span>,
  },
  {
    key: 'course',
    header: 'Course',
    cellClassName: CELL,
    render: (row) => <span className="font-mono text-xs font-semibold text-ink-secondary">{row.courseCode || '—'}</span>,
  },
  {
    key: 'absent',
    header: 'Absent / total',
    align: 'right',
    cellClassName: CELL,
    render: (row) => (
      <span className="tabular-nums text-ink-primary">
        {row.absentSessions ?? '—'} / {row.totalSessions ?? '—'}
      </span>
    ),
  },
  {
    key: 'result',
    header: 'Result',
    cellClassName: 'py-1.5',
    render: (row) => {
      if (row.error) return <span className="text-xs font-medium text-red-600">{row.error}</span>;
      if (!row.result) return null;
      const style = RESULT_STYLE[row.result];
      return <span className={cn('inline-flex rounded-sm px-1.5 py-px text-[11px] font-semibold', style.className)}>{style.label}</span>;
    },
  },
];

interface AttendanceImportPreviewPanelProps {
  preview: AttendanceImportPreview;
  isConfirming: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * The uploaded file before it is imported: one header line with the file, the row filters (with their counts) and
 * the actions, over a compact table read from the server a page at a time.
 */
export function AttendanceImportPreviewPanel({ preview, isConfirming, onConfirm, onCancel }: AttendanceImportPreviewPanelProps) {
  const [filter, setFilter] = useState<AttendanceImportFilter>(preview.rowsFilter);
  const [page, setPage] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const rows = useAttendanceImportRows(preview, filter, page);

  const filters: { value: AttendanceImportFilter; label: string; count: number }[] = [
    { value: 'ALL', label: 'All', count: preview.totalRows },
    ...(preview.errorRows > 0 ? [{ value: 'ERROR' as const, label: 'Errors', count: preview.errorRows }] : []),
    { value: 'OK', label: 'OK', count: preview.okRows },
    { value: 'WARNING', label: 'Warning', count: preview.warningRows },
    { value: 'FAIL', label: 'Attendance fail', count: preview.failRows },
  ];
  const total = filters.find((f) => f.value === filter)?.count ?? 0;

  const downloadErrors = async () => {
    setDownloading(true);
    try {
      downloadFile('attendance-errors.csv', await attendanceService.downloadImportErrors(preview.importId));
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setDownloading(false);
    }
  };

  const secondary =
    'inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-[13px] font-medium ' +
    'text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50';

  return (
    <section aria-label="Import preview" className="flex flex-col overflow-hidden rounded-lg border border-line/80 bg-white shadow-2xs">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line-soft px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <FileSpreadsheet className="size-4 shrink-0 text-brand" aria-hidden />
          <span className="truncate text-sm font-semibold text-ink-primary">{preview.fileName}</span>
        </div>

        <div role="group" aria-label="Filter preview rows" className="inline-flex h-8 items-center rounded-md border border-line bg-surface-page p-0.5">
          {filters.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => {
                setFilter(f.value);
                setPage(0);
              }}
              className={cn(
                'inline-flex h-6 items-center gap-1.5 rounded-sm px-2 text-xs font-medium transition-colors',
                filter === f.value ? 'bg-white font-semibold text-ink-primary shadow-2xs' : 'text-ink-muted hover:text-ink-primary',
              )}
            >
              <span className={cn('size-1.5 rounded-full', DOT[f.value])} aria-hidden />
              {f.label}
              <span className="tabular-nums text-ink-subtle">{formatCount(f.count)}</span>
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={onCancel} className={secondary}>
            Cancel
          </button>
          {preview.errorRows > 0 && (
            <button type="button" onClick={downloadErrors} disabled={downloading} className={secondary}>
              <Download className="size-3.5" aria-hidden /> Errors CSV
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            disabled={preview.validRows === 0 || isConfirming}
            className="inline-flex h-8 items-center rounded-md bg-brand px-3 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-50"
          >
            {isConfirming ? 'Importing…' : `Import ${formatCount(preview.validRows)} valid row${preview.validRows === 1 ? '' : 's'}`}
          </button>
        </div>
      </header>

      <StaticTable
        stickyHeader
        className="max-h-90 overflow-auto"
        columns={columns}
        rows={rows.data?.items ?? []}
        rowKey={(row) => String(row.lineNumber)}
        loading={rows.isLoading}
        error={rows.isError ? 'Could not load these rows.' : undefined}
        onRetry={() => rows.refetch()}
        minWidth="640px"
        emptyTitle="No rows in this view"
        emptyDescription="Pick another filter above."
      />
      <Pagination page={page} pageSize={IMPORT_PAGE_SIZE} total={total} noun="rows" onChange={setPage} />
    </section>
  );
}
