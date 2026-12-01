// Bulk selection action bar and confirmation dialog for deleting completed/rejected advisor requests.

import { useMemo, useState } from 'react';
import { SpinnerGap, Trash } from '@phosphor-icons/react';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { isAdvisorDeletableStatus } from '../../../appointment/components/AppointmentRequestCard';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';

export function useAdvisorBulkSelection(visibleDays: Array<{ items: AdvisorAppointment[] }>) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);

  const eligibleIds = useMemo(
    () =>
      visibleDays.flatMap((entry) =>
        entry.items.filter((item) => isAdvisorDeletableStatus(item.status)).map((item) => item.id),
      ),
    [visibleDays],
  );
  const eligibleSet = useMemo(() => new Set(eligibleIds), [eligibleIds]);
  const activeSelectedIds = useMemo(
    () => Array.from(selectedIds).filter((id) => eligibleSet.has(id)),
    [selectedIds, eligibleSet],
  );

  const exitSelection = () => {
    setSelectionMode(false);
    setSelectedIds(new Set());
    setConfirmOpen(false);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return {
    selectionMode,
    setSelectionMode,
    selectedIds,
    eligibleIds,
    activeSelectedIds,
    confirmOpen,
    setConfirmOpen,
    exitSelection,
    toggleSelect,
    selectAll: () => setSelectedIds(new Set(eligibleIds)),
    clearSelection: () => setSelectedIds(new Set()),
  };
}

interface BulkDeleteBarProps {
  selectedCount: number;
  eligibleCount: number;
  isDeleting: boolean;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onRequestDelete: () => void;
}

export function AdvisorBulkDeleteBar({
  selectedCount,
  eligibleCount,
  isDeleting,
  onSelectAll,
  onClearSelection,
  onRequestDelete,
}: BulkDeleteBarProps) {
  const allSelected = eligibleCount > 0 && selectedCount === eligibleCount;

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-surface-page px-4 py-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={allSelected ? onClearSelection : onSelectAll}
          disabled={eligibleCount === 0 || isDeleting}
          className={
            'inline-flex h-7 items-center rounded-md border border-line bg-white px-2.5 text-xs ' +
            'font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary ' +
            'disabled:cursor-not-allowed disabled:opacity-45'
          }
        >
          {allSelected ? 'Clear selection' : `Select all (${eligibleCount})`}
        </button>
        <span className="font-medium tabular-nums text-ink-primary">{selectedCount} selected</span>
        <span className="hidden text-ink-subtle sm:inline">· Closed requests only</span>
      </div>

      <button
        type="button"
        disabled={selectedCount === 0 || isDeleting}
        onClick={onRequestDelete}
        className={
          'inline-flex h-7 items-center gap-1.5 rounded-md bg-red-600 px-2.5 text-xs font-semibold text-white ' +
          'transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-45'
        }
      >
        <Trash className="size-3.5" aria-hidden />
        Delete ({selectedCount})
      </button>
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  count: number;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function AdvisorBulkDeleteModal({ open, count, isDeleting, onClose, onConfirm }: ConfirmModalProps) {
  const noun = count === 1 ? 'advising request' : 'advising requests';
  return (
    <Modal open={open} onClose={isDeleting ? () => {} : onClose} title="Delete advising requests" className="w-full max-w-md">
      <ModalHeader
        tone="danger"
        icon={<Trash className="size-[18px]" aria-hidden />}
        title={`Delete ${count} ${noun}?`}
        description="Only closed requests (completed, rejected, no-show, cancelled, or expired) will be removed from your list. Student records remain intact."
        onClose={onClose}
        closeDisabled={isDeleting}
        divided={false}
      />
      <ModalFooter>
        <button type="button" disabled={isDeleting} onClick={onClose} className={modalButtonClass('secondary')}>
          Cancel
        </button>
        <button type="button" disabled={isDeleting} onClick={onConfirm} className={modalButtonClass('danger')}>
          {isDeleting ? <SpinnerGap className="size-4 animate-spin" aria-hidden /> : null}
          Delete {count}
        </button>
      </ModalFooter>
    </Modal>
  );
}
