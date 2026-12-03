// Single-shot advisor text response form for an assigned student's ticket (comment + resolve/reject).

import { CheckCircle, Prohibit } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { MAX_TICKET_COMMENT, type TicketDecision } from '../../hooks/useAdvisorTicket';
import {
  studentLabelClass,
  studentPrimaryButtonClass,
  studentTextareaClass,
} from '@/shared/components/learning/studentStyles';

interface TicketResponseFormProps {
  value: string;
  error: string;
  busy: 'claim' | TicketDecision | null;
  onChange: (value: string) => void;
  onRespond: (kind: TicketDecision) => void;
}

export function TicketResponseForm({
  value,
  error,
  busy,
  onChange,
  onRespond,
}: TicketResponseFormProps) {
  const trimmed = value.trim();

  return (
    <div className="border-t border-line bg-white p-5 sm:px-6">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor="advisor-ticket-comment" className={cn(studentLabelClass, 'mb-0')}>
          Advisor comment <span className="text-red-600">*</span>
        </label>
        <span className="text-[11px] tabular-nums text-ink-subtle">
          {value.length}/{MAX_TICKET_COMMENT}
        </span>
      </div>
      <p className="mt-0.5 text-xs text-ink-muted">
        Send a direct written answer to close this ticket. For complex cases that require live discussion, use{' '}
        <strong className="font-semibold text-ink-secondary">Schedule Appointment</strong> above.
      </p>

      <textarea
        id="advisor-ticket-comment"
        rows={4}
        maxLength={MAX_TICKET_COMMENT}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        placeholder="Write your advice, action steps, or feedback for the student..."
        className={cn(studentTextareaClass(!!error), 'mt-2.5')}
      />
      {error && <p className="mt-1 text-xs font-semibold text-red-600">{error}</p>}

      <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => onRespond('reject')}
          disabled={busy !== null || !trimmed}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-md border border-red-300 bg-white px-3.5 text-xs font-semibold text-red-700',
            'transition-colors hover:border-red-400 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50',
          )}
        >
          <Prohibit className="size-4" aria-hidden />
          {busy === 'reject' ? 'Rejecting…' : 'Reject'}
        </button>
        <button
          type="button"
          onClick={() => onRespond('resolve')}
          disabled={busy !== null || !trimmed}
          className={studentPrimaryButtonClass}
        >
          <CheckCircle className="size-4" aria-hidden />
          {busy === 'resolve' ? 'Sending…' : 'Send comment & resolve'}
        </button>
      </div>
    </div>
  );
}
