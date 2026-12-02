// Footer action buttons for the advisor appointment action modal, built on ModalFooter.

import { CheckCircle as CheckCircle2, SpinnerGap, UserMinus as UserX, XCircle } from '@phosphor-icons/react';
import { ModalFooter, modalButtonClass } from '@/shared/components/ui/ModalParts';
import {
  APPOINTMENT_RESULT_UPDATE_ENABLED,
  FEATURE_PENDING_TOOLTIP,
  type ActionMode,
} from './types';

interface AppointmentModalFooterProps {
  status: string;
  startTime: string;
  endTime: string;
  mode: ActionMode;
  isUpdating: boolean;
  isCancelling: boolean;
  onBack: () => void;
  onEnterMode: (mode: ActionMode) => void;
  onAccept: () => void;
  onReject: () => void;
  onCancel: () => void;
  onNoShow: () => void;
  /** The report is written in the Report & Rating tab only; completing means filing it there. */
  onOpenReport: () => void;
}

export function AppointmentModalFooter({
  status,
  startTime,
  endTime,
  mode,
  isUpdating,
  isCancelling,
  onBack,
  onEnterMode,
  onAccept,
  onReject,
  onCancel,
  onNoShow,
  onOpenReport,
}: AppointmentModalFooterProps) {
  const isPending = status === 'PENDING';
  const isAccepted = status === 'ACCEPTED';
  const isAwaitingReport = status === 'AWAITING_REPORT';
  const nowMs = Date.now();
  // Cancelling is only possible before the start (the backend refuses afterwards), so hide it once it began.
  const hasStarted = new Date(startTime).getTime() <= nowMs;
  const hasEnded = new Date(endTime).getTime() <= nowMs;
  const inSession = isAccepted && hasStarted && !hasEnded;
  const busy = isUpdating || isCancelling;
  // Closing lives on the header X; with no idle actions left (e.g. rejected, cancelled) the footer would be empty.
  const hasIdleActions = isPending || isAccepted || isAwaitingReport;
  if (mode === 'idle' && !hasIdleActions) return null;

  const hint =
    mode !== 'idle'
      ? null
      : isPending
        ? 'Accept to hold the slot, or reject with a reason.'
        : inSession
          ? 'Session in progress. It can no longer be cancelled.'
          : isAccepted && !hasStarted
            ? 'Accepted. You can still cancel with notice before the session starts.'
            : null;

  return (
    <ModalFooter start={hint ? <span className="text-xs text-ink-muted">{hint}</span> : undefined}>
      {mode !== 'idle' && (
        <button type="button" onClick={onBack} disabled={busy} className={modalButtonClass('secondary')}>
          Back
        </button>
      )}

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
          <button type="button" onClick={onAccept} disabled={isUpdating} className={modalButtonClass('primary')}>
            {isUpdating ? (
              <SpinnerGap className="size-4 animate-spin" aria-hidden />
            ) : (
              <CheckCircle2 className="size-4" aria-hidden />
            )}
            Accept
          </button>
        </>
      )}

      {isPending && mode === 'reject' && (
        <button type="button" onClick={onReject} disabled={isUpdating} className={modalButtonClass('danger')}>
          {isUpdating && <SpinnerGap className="size-4 animate-spin" aria-hidden />}
          Confirm rejection
        </button>
      )}

      {isAccepted && mode === 'idle' && (
        <>
          {!hasStarted && (
            <button type="button" onClick={() => onEnterMode('cancel')} disabled={busy} className={modalButtonClass('secondary')}>
              <XCircle className="size-4" aria-hidden />
              Cancel appointment
            </button>
          )}
          {hasEnded && (
            <button
              type="button"
              onClick={() => onEnterMode('noShow')}
              disabled={busy || !APPOINTMENT_RESULT_UPDATE_ENABLED}
              title={APPOINTMENT_RESULT_UPDATE_ENABLED ? undefined : FEATURE_PENDING_TOOLTIP}
              aria-disabled={!APPOINTMENT_RESULT_UPDATE_ENABLED}
              className={modalButtonClass('secondary')}
            >
              <UserX className="size-4" aria-hidden />
              No-show
            </button>
          )}
        </>
      )}

      {isAccepted && mode === 'cancel' && (
        <button type="button" onClick={onCancel} disabled={isCancelling} className={modalButtonClass('danger')}>
          {isCancelling && <SpinnerGap className="size-4 animate-spin" aria-hidden />}
          Confirm cancellation
        </button>
      )}

      {(isAccepted || isAwaitingReport) && mode === 'noShow' && (
        <button type="button" onClick={onNoShow} disabled={isUpdating} className={modalButtonClass('danger')}>
          {isUpdating && <SpinnerGap className="size-4 animate-spin" aria-hidden />}
          Confirm no-show
        </button>
      )}

      {isAwaitingReport && mode === 'idle' && (
        <>
          <button type="button" onClick={() => onEnterMode('noShow')} className={modalButtonClass('secondary')}>
            Mark no-show
          </button>
          <button
            type="button"
            onClick={onOpenReport}
            disabled={busy || !APPOINTMENT_RESULT_UPDATE_ENABLED}
            title={APPOINTMENT_RESULT_UPDATE_ENABLED ? undefined : FEATURE_PENDING_TOOLTIP}
            aria-disabled={!APPOINTMENT_RESULT_UPDATE_ENABLED}
            className={modalButtonClass('primary')}
          >
            <CheckCircle2 className="size-4" aria-hidden />
            Write report
          </button>
        </>
      )}

    </ModalFooter>
  );
}
