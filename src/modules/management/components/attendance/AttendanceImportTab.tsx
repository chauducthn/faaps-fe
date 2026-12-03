import { useMemo, useState } from 'react';
import { Clock, FileXls as FileSpreadsheet, Trash } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { apiErrorMessage } from '../../../../shared/lib/apiError';
import { StaticTable, type StaticColumn } from '../../../../shared/components/common/table/StaticTable';
import { useAttendanceImportMutations, useAttendanceImports } from '../../hooks/queries/useAttendance';
import { ConfirmDialog } from '../ConfirmDialog';
import type { AttendanceImportHistoryItem, AttendanceImportPreview } from '../../types/attendance';
import { AttendanceImportPreviewPanel } from './AttendanceImportPreviewTable';

const importHistoryColumns: StaticColumn<AttendanceImportHistoryItem>[] = [
  {
    key: 'fileName',
    header: 'File',
    render: (record) => (
      <span className="inline-flex items-center gap-2 font-semibold text-ink-primary">
        <FileSpreadsheet className="size-4 shrink-0 text-brand" aria-hidden />
        {record.fileName}
      </span>
    ),
  },
  {
    key: 'rowCount',
    header: 'Rows',
    align: 'center',
    cellClassName: 'whitespace-nowrap',
    render: (r) => <span className="font-medium tabular-nums text-ink-secondary">{r.rowCount}</span>,
  },
  {
    key: 'warningCount',
    header: 'Warnings',
    align: 'center',
    cellClassName: 'whitespace-nowrap',
    render: (r) => (
      <span
        className={cn(
          'inline-flex rounded-sm px-2 py-0.5 text-xs font-semibold tabular-nums',
          r.warningCount > 0 ? 'bg-amber-50 text-amber-700' : 'text-ink-subtle',
        )}
      >
        {r.warningCount}
      </span>
    ),
  },
  {
    key: 'failCount',
    header: 'Attendance fails',
    align: 'center',
    cellClassName: 'whitespace-nowrap',
    render: (r) => (
      <span
        className={cn(
          'inline-flex rounded-sm px-2 py-0.5 text-xs font-semibold tabular-nums',
          r.failCount > 0 ? 'bg-red-50 text-red-600' : 'text-ink-subtle',
        )}
      >
        {r.failCount}
      </span>
    ),
  },
  {
    key: 'confirmedAt',
    header: 'Imported at',
    align: 'center',
    cellClassName: 'whitespace-nowrap',
    render: (r) => <span className="tabular-nums text-ink-muted">{new Date(r.confirmedAt).toLocaleString('en-GB')}</span>,
  },
];

interface AttendanceImportTabProps {
  current: AttendanceImportPreview | null;
  error: string | null;
  isConfirming: boolean;
  onConfirm: (importId: string) => Promise<{ rowCount: number }>;
  onClearCurrent: () => void;
  onError: (message: string | null) => void;
}

/** Review an uploaded attendance preview, confirm it, and inspect earlier imports. */
export function AttendanceImportTab({
  current,
  error,
  isConfirming,
  onConfirm,
  onClearCurrent,
  onError,
}: AttendanceImportTabProps) {
  const imports = useAttendanceImports();
  const history = useMemo(() => imports.data ?? [], [imports.data]);
  const { bulkDelete } = useAttendanceImportMutations();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // Only ids still in the list count: a row deleted or gone after a refresh drops out of the selection.
  const selectedIds = useMemo(() => history.filter((item) => selected.has(item.id)).map((item) => item.id), [history, selected]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedRows = selectedIds.reduce((sum, id) => sum + (history.find((item) => item.id === id)?.rowCount ?? 0), 0);
  const plural = (n: number, word: string) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

  const runBulkDelete = async () => {
    try {
      const deleted = await bulkDelete.mutateAsync(selectedIds);
      toast.success(`Deleted ${plural(deleted, 'import')}.`);
      setSelected(new Set());
      setConfirmingDelete(false);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const runConfirm = async () => {
    if (!current) return;
    try {
      const done = await onConfirm(current.importId);
      toast.success(`Imported ${done.rowCount} row${done.rowCount === 1 ? '' : 's'}.`);
      onClearCurrent();
    } catch (err) {
      onError(apiErrorMessage(err));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p role="alert" className="rounded-lg border border-red-200/80 bg-red-50 px-4 py-2.5 text-[13px] font-medium text-red-700">
          {error}
        </p>
      )}

      {current && (
        <AttendanceImportPreviewPanel
          key={current.importId}
          preview={current}
          isConfirming={isConfirming}
          onConfirm={runConfirm}
          onCancel={onClearCurrent}
        />
      )}

      <section aria-labelledby="history" className="overflow-hidden rounded-lg border border-line/80 bg-white shadow-2xs">
        <div className="flex items-center gap-2 border-b border-line-soft px-4 py-2.5">
          <Clock className="size-4 text-brand" aria-hidden />
          <h2 id="history" className="text-sm font-semibold text-ink-primary">Import history</h2>
          {history.length > 0 && <span className="text-xs tabular-nums text-ink-subtle">{history.length}</span>}
          {selectedIds.length > 0 && (
            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs font-medium text-ink-muted">{selectedIds.length} selected</span>
              <button
                type="button"
                onClick={() => setSelected(new Set())}
                className="h-7 rounded-md px-2 text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className={
                  'inline-flex h-7 items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 text-xs ' +
                  'font-semibold text-red-600 transition-colors hover:bg-red-100'
                }
              >
                <Trash className="size-3.5" aria-hidden /> Delete selected
              </button>
            </div>
          )}
        </div>
        {!imports.isLoading && history.length === 0 ? (
          <p className="px-4 py-6 text-center text-[13px] text-ink-muted">
            No attendance imported yet. Use <span className="font-medium text-ink-secondary">Upload file</span> to start.
          </p>
        ) : (
          <StaticTable
            stickyHeader
            className="max-h-80 overflow-auto"
            columns={importHistoryColumns}
            rows={history}
            rowKey={(record) => record.id}
            selection={{
              selectedIds: selectedSet,
              allSelected: history.length > 0 && selectedIds.length === history.length,
              someSelected: selectedIds.length > 0 && selectedIds.length < history.length,
              onToggleAll: (checked) => setSelected(checked ? new Set(history.map((item) => item.id)) : new Set()),
              onToggleOne: (id, checked) =>
                setSelected((prev) => {
                  const next = new Set(prev);
                  if (checked) next.add(id);
                  else next.delete(id);
                  return next;
                }),
              label: (record) => `import ${record.fileName}`,
            }}
            loading={imports.isLoading}
            emptyTitle="No attendance imported yet"
            minWidth="560px"
          />
        )}
      </section>

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete selected imports?"
        destructive
        isLoading={bulkDelete.isPending}
        message={`Delete ${plural(selectedIds.length, 'import')} from the history?`}
        targetHeading="Imports"
        targetLabel={plural(selectedIds.length, 'file')}
        metaHeading="Rows in these files"
        metaValue={selectedRows.toLocaleString('en-US')}
        note="Student attendance records already imported are kept. Only the import history and its stored rows are removed."
        confirmLabel={`Delete ${plural(selectedIds.length, 'import')}`}
        onCancel={() => {
          if (!bulkDelete.isPending) setConfirmingDelete(false);
        }}
        onConfirm={() => void runBulkDelete()}
      />
    </div>
  );
}
