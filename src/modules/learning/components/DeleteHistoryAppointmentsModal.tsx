// Bulk-selection toolbar and confirmation dialog for removing past appointments from History.

import { SpinnerGap, Trash } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { useDeleteHistoryAppointmentsMutation } from '../../appointment/hooks/mutations/useAppointmentMutations';

export function HistoryBulkToolbar({
  totalCount,
  selecting,
  selectedCount,
  allSelected,
  onStartSelect,
  onCancelSelect,
  onToggleSelectAll,
  onRequestDelete,
}: {
  totalCount: number;
  selecting: boolean;
  selectedCount: number;
  allSelected: boolean;
  onStartSelect: () => void;
  onCancelSelect: () => void;
  onToggleSelectAll: () => void;
  onRequestDelete: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line-soft bg-surface-page/60 px-3 py-1.5">
      {selecting ? (
        <>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-secondary">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={onToggleSelectAll}
              className="size-3.5 rounded-sm border-line accent-brand"
            />
            Select all
            <span className="tabular-nums text-ink-subtle">({selectedCount})</span>
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onCancelSelect}
              className="inline-flex h-6 items-center rounded-md px-2 text-[11px] font-medium text-ink-secondary hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={onRequestDelete}
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded-md bg-red-600 px-2 text-[11px] font-semibold text-white',
                'transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50',
              )}
            >
              <Trash className="size-3" aria-hidden />
              Delete ({selectedCount})
            </button>
          </div>
        </>
      ) : (
        <>
          <span className="text-[11px] tabular-nums text-ink-subtle">
            {totalCount} past {totalCount === 1 ? 'appointment' : 'appointments'}
          </span>
          <button
            type="button"
            onClick={onStartSelect}
            className={cn(
              'inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-medium',
              'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary',
            )}
          >
            <Trash className="size-3" aria-hidden />
            Select to delete
          </button>
        </>
      )}
    </div>
  );
}

export function DeleteHistoryAppointmentsModal({
  ids,
  onClose,
  onDeleted,
}: {
  ids: string[];
  onClose: () => void;
  onDeleted: (deletedIds: string[]) => void;
}) {
  const removeMutation = useDeleteHistoryAppointmentsMutation();
  const count = ids.length;
  const open = count > 0;

  const confirm = () => {
    if (count === 0) return;
    removeMutation.mutate(ids, {
      onSuccess: () => {
        onDeleted(ids);
        onClose();
      },
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="Delete appointment history" className="max-w-[440px]">
      <ModalHeader
        icon={<Trash aria-hidden />}
        tone="danger"
        divided={false}
        title="Delete appointment history"
        description={
          count === 1
            ? 'Remove 1 selected appointment from your history? This cannot be undone.'
            : `Remove ${count} selected appointments from your history? This cannot be undone.`
        }
        onClose={onClose}
        closeDisabled={removeMutation.isPending}
      />
      <ModalFooter>
        <button
          type="button"
          onClick={onClose}
          disabled={removeMutation.isPending}
          className={modalButtonClass('secondary')}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={confirm}
          disabled={removeMutation.isPending}
          className={modalButtonClass('danger')}
        >
          {removeMutation.isPending && <SpinnerGap className="size-4 animate-spin" aria-hidden />}
          Delete ({count})
        </button>
      </ModalFooter>
    </Modal>
  );
}
