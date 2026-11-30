// Footer action buttons for the advisor appointment action modal.

import { CheckCircle as CheckCircle2, UserMinus as UserX, XCircle } from '@phosphor-icons/react';
import { modalButtonClass } from '@/shared/components/ui/ModalParts';
import {
  APPOINTMENT_RESULT_UPDATE_ENABLED,
  FEATURE_PENDING_TOOLTIP,
  type ActionMode,
} from './types';

interface AppointmentModalFooterProps {
  status: string;
  endTime: string;
  mode: ActionMode;
  isUpdating: boolean;
  isCancelling: boolean;
  onClose: () => void;
  onBack: () => void;
  onEnterMode: (mode: ActionMode) => void;
  onAccept: () => void;
  onReject: () => void;
  onCancel: () => void;
  onNoShow: () => void;
  onComplete: () => void;
  onSaveSummary: () => void;
}

export function AppointmentModalFooter({
  status,
  endTime,
  mode,
  isUpdating,
  isCancelling,
  onClose,
  onBack,
  onEnterMode,
  onAccept,
  onReject,
  onCancel,
  onNoShow,
  onComplete,
  onSaveSummary,
}: AppointmentModalFooterProps) {
  const isPending = status === 'PENDING';
  const isAccepted = status === 'ACCEPTED';
  const isAwaitingReport = status === 'AWAITING_REPORT';
  const isCompleted = status === 'COMPLETED';
  const hasEnded = new Date(endTime).getTime() <= Date.now();
  const busy = isUpdating || isCancelling;

  return (
    <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface-page px-5 py-3.5">
      <button
        type="button"
        onClick={mode === 'idle' ? onClose : onBack}
        disabled={busy}
        className={modalButtonClass('secondary')}
      >
        {mode === 'idle' ? 'Close' : 'Back'}
      </button>

      {isPending && mode === 'idle' && (
        <>
          <button
            type="button"
            onClick={() => onEnterMode('reject')}
            disabled={isUpdating}
            className={modalButtonClass(
              'danger',
              'border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 focus-visible:ring-red-500/30',
            )}
          >
            <XCircle className="size-4" aria-hidden />
            Reject
          </button>
          <button
            type="button"
            onClick={onAccept}
            disabled={isUpdating}
            className={modalButtonClass('primary')}
          >
            <CheckCircle2 className="size-4" aria-hidden />
            {isUpdating ? 'Updating...' : 'Accept'}
          </button>
        </>
      )}

      {isPending && mode === 'reject' && (
        <button type="button" onClick={onReject} disabled={isUpdating} className={modalButtonClass('danger')}>
          {isUpdating ? 'Rejecting...' : 'Confirm rejection'}
        </button>
      )}

      {isAccepted && mode === 'idle' && (
        <>
          <button
            type="button"
            onClick={() => onEnterMode('cancel')}
            disabled={busy}
            className={modalButtonClass('secondary')}
          >
            <XCircle className="size-4" aria-hidden />
            Cancel appointment
          </button>
          {hasEnded && <button
            type="button"
            onClick={() => onEnterMode('noShow')}
            disabled={busy || !APPOINTMENT_RESULT_UPDATE_ENABLED}
            title={APPOINTMENT_RESULT_UPDATE_ENABLED ? undefined : FEATURE_PENDING_TOOLTIP}
            aria-disabled={!APPOINTMENT_RESULT_UPDATE_ENABLED}
            className={modalButtonClass('secondary')}
          >
            <UserX className="size-4" aria-hidden />
            No-show
          </button>}
          {hasEnded && <button
            type="button"
            onClick={() => onEnterMode('complete')}
            disabled={busy || !APPOINTMENT_RESULT_UPDATE_ENABLED}
            title={APPOINTMENT_RESULT_UPDATE_ENABLED ? undefined : FEATURE_PENDING_TOOLTIP}
            aria-disabled={!APPOINTMENT_RESULT_UPDATE_ENABLED}
            className={modalButtonClass('primary')}
          >
            <CheckCircle2 className="size-4" aria-hidden />
            Complete
          </button>}
        </>
      )}

      {isAccepted && mode === 'cancel' && (
        <button type="button" onClick={onCancel} disabled={isCancelling} className={modalButtonClass('danger')}>
          {isCancelling ? 'Cancelling...' : 'Confirm cancellation'}
        </button>
      )}

      {(isAccepted || isAwaitingReport) && mode === 'noShow' && (
        <button type="button" onClick={onNoShow} disabled={isUpdating} className={modalButtonClass('danger')}>
          {isUpdating ? 'Saving...' : 'Confirm no-show'}
        </button>
      )}

      {(isAccepted || isAwaitingReport) && mode === 'complete' && (
        <button type="button" onClick={onComplete} disabled={isUpdating} className={modalButtonClass('primary')}>
          <CheckCircle2 className="size-4" aria-hidden />
          {isUpdating ? 'Saving...' : 'Confirm completion'}
        </button>
      )}

      {isAwaitingReport && mode === 'idle' && <button type="button" onClick={() => onEnterMode('noShow')}
        className={modalButtonClass('secondary')}>Mark no-show</button>}

      {isCompleted && mode === 'idle' && (
        <button
          type="button"
          onClick={() => onEnterMode('editSummary')}
          disabled={isUpdating || !APPOINTMENT_RESULT_UPDATE_ENABLED}
          title={APPOINTMENT_RESULT_UPDATE_ENABLED ? undefined : FEATURE_PENDING_TOOLTIP}
          aria-disabled={!APPOINTMENT_RESULT_UPDATE_ENABLED}
          className={modalButtonClass('primary')}
        >
          Edit summary
        </button>
      )}

      {isCompleted && mode === 'editSummary' && (
        <button type="button" onClick={onSaveSummary} disabled={isUpdating} className={modalButtonClass('primary')}>
          {isUpdating ? 'Saving...' : 'Save summary'}
        </button>
      )}
    </div>
  );
}
