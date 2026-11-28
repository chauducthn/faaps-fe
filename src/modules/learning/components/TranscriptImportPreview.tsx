import { useState } from 'react';
import { CheckCircle, DownloadSimple, WarningCircle } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import type { ImportPreview } from '../../academic/services/studentAcademicService';
import { TranscriptImportRowsTable } from './TranscriptImportRowsTable';
import { studentChipActiveClass, studentChipClass, studentPrimaryButtonClass } from '@/shared/components/learning/studentStyles';

interface TranscriptImportPreviewProps {
  preview: ImportPreview;
  busy: boolean;
  onConfirm: (skipErrors?: boolean) => void;
  onDownloadErrors: (id: string) => void;
  onCancel: () => void;
}

export function TranscriptImportPreview({
  preview,
  busy,
  onConfirm,
  onDownloadErrors,
  onCancel,
}: TranscriptImportPreviewProps) {
  const [filter, setFilter] = useState<'all' | 'valid' | 'errors'>('all');
  const validCount = preview.rowCount - preview.errorCount;
  const filteredRows =
    filter === 'errors'
      ? preview.rows.filter((r) => r.error !== null)
      : filter === 'valid'
        ? preview.rows.filter((r) => r.error === null)
        : preview.rows;

  const chipCls = (active: boolean) => (active ? studentChipActiveClass : studentChipClass);

  return (
    <div className="space-y-3 rounded-lg border border-line bg-surface-page p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <StatusPill tone="success" icon={<CheckCircle className="size-3.5" weight="fill" />}>
            {validCount} valid
          </StatusPill>
          {preview.errorCount > 0 && (
            <StatusPill tone="danger" icon={<WarningCircle className="size-3.5" weight="fill" />}>
              {preview.errorCount} error(s)
            </StatusPill>
          )}
        </div>

        {preview.errorCount > 0 && (
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setFilter('all')} className={chipCls(filter === 'all')}>
              All ({preview.rowCount})
            </button>
            <button type="button" onClick={() => setFilter('valid')} className={chipCls(filter === 'valid')}>
              Valid ({validCount})
            </button>
            <button type="button" onClick={() => setFilter('errors')} className={chipCls(filter === 'errors')}>
              Errors ({preview.errorCount})
            </button>
          </div>
        )}
      </div>

      <TranscriptImportRowsTable preview={{ ...preview, rows: filteredRows }} />

      <div className="flex flex-wrap items-center gap-3">
        {preview.errorCount === 0 ? (
          <button
            type="button"
            disabled={busy || validCount === 0}
            onClick={() => onConfirm(false)}
            className={studentPrimaryButtonClass}
          >
            {busy ? 'Importing...' : `Confirm import (${preview.rowCount})`}
          </button>
        ) : validCount > 0 ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onConfirm(true)}
            className={studentPrimaryButtonClass}
          >
            {busy ? 'Importing...' : `Import ${validCount} valid row(s) & skip ${preview.errorCount} error(s)`}
          </button>
        ) : null}

        {preview.errorCount > 0 && (
          <button
            type="button"
            onClick={() => onDownloadErrors(preview.importId)}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 text-xs font-semibold text-red-700',
              'transition-colors hover:bg-red-50',
            )}
          >
            <DownloadSimple className="size-4" aria-hidden />
            Error report (.xlsx)
          </button>
        )}

        <button
          type="button"
          onClick={onCancel}
          className="text-[13px] font-semibold text-ink-muted transition-colors hover:text-ink-primary"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
