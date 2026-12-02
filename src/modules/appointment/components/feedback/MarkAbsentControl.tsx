// "Student did not attend" alternative to the mandatory report for a session that has ended.

import { useState } from 'react';
import { UserMinus } from '@phosphor-icons/react';
import { useUpdateAppointmentStatusMutation } from '../../hooks/mutations/useAppointmentMutations';
import { FEEDBACK_INPUT_CLASS } from './AdvisorRatingFields';

const NOTE_MAX = 1000;

export function MarkAbsentControl({ appointmentId, onMarked }: { appointmentId: string; onMarked: () => void }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const mutation = useUpdateAppointmentStatusMutation();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          'inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-xs font-medium ' +
          'text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary'
        }
      >
        <UserMinus className="size-3.5" aria-hidden />
        Student did not attend
      </button>
    );
  }

  return (
    <div className="flex w-full flex-wrap items-center gap-2 rounded-md border border-line bg-surface-page/60 p-2">
      <input
        aria-label="Absence note"
        value={note}
        maxLength={NOTE_MAX}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional note, e.g. waited 15 minutes"
        className={`${FEEDBACK_INPUT_CLASS} h-8 min-w-0 flex-1`}
      />
      <button
        type="button"
        disabled={mutation.isPending}
        onClick={() => setOpen(false)}
        className="inline-flex h-8 items-center rounded-md px-3 text-xs font-medium text-ink-secondary hover:bg-surface-hover"
      >
        Back
      </button>
      <button
        type="button"
        disabled={mutation.isPending}
        onClick={() =>
          mutation.mutate(
            { id: appointmentId, body: { status: 'NO_SHOW', reason: note.trim() || undefined } },
            { onSuccess: onMarked },
          )
        }
        className={
          'inline-flex h-8 items-center rounded-md bg-red-600 px-3 text-xs font-semibold text-white ' +
          'transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50'
        }
      >
        Mark as no-show
      </button>
    </div>
  );
}
