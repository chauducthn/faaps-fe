// Required summary before closing a ticket: a resolution summary, or the reason for rejecting it.

import { useEffect, useRef } from 'react';
import { CheckCircle, Prohibit } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { MAX_TICKET_MESSAGE, type TicketDecision } from '../../hooks/useAdvisorTicket';
import {
  studentLabelClass,
  studentSecondaryButtonClass,
  studentTextareaClass,
} from '@/shared/components/learning/studentStyles';

const COPY = {
  resolve: {
    label: 'Resolution summary',
    hint: '(shared with the student)',
    placeholder: 'Summarise the advice and the next steps for the student...',
    confirm: 'Confirm Resolution',
    pending: 'Closing…',
  },
  reject: {
    label: 'Reason for rejection',
    hint: '(required — shared with the student)',
    placeholder: 'Explain why this request cannot be handled as asked...',
    confirm: 'Confirm Rejection',
    pending: 'Rejecting…',
  },
} as const;

export const TEXTAREA_CLASS = cn(
  studentTextareaClass(),
  'mt-2 px-3.5 py-3 aria-[invalid=true]:border-red-400',
);

interface TicketDecisionPanelProps {
  kind: TicketDecision;
  value: string;
  error: string;
  pending: boolean;
  onChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export function TicketDecisionPanel({ kind, value, error, pending, onChange, onCancel, onConfirm }: TicketDecisionPanelProps) {
  const copy = COPY[kind];
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const Icon = kind === 'resolve' ? CheckCircle : Prohibit;

  useEffect(() => {
    const raf = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(raf);
  }, [kind]);

  return (
    <div
      id={`advisor-${kind}-panel`}
      className={cn('border-t p-5 sm:px-6', kind === 'resolve' ? 'border-emerald-200 bg-emerald-50/60' : 'border-red-200 bg-red-50/60')}
    >
      <label htmlFor={`advisor-${kind}-summary`} className={cn(studentLabelClass, 'mb-0')}>
        {copy.label} <span className="font-medium text-ink-muted">{copy.hint}</span>
      </label>
      <textarea
        id={`advisor-${kind}-summary`}
        ref={inputRef}
        rows={3}
        maxLength={MAX_TICKET_MESSAGE}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        placeholder={copy.placeholder}
        className={TEXTAREA_CLASS}
      />
      {error && <p className="mt-1 text-[12px] font-semibold text-red-600">{error}</p>}
      <div className="mt-3 flex flex-wrap items-center justify-end gap-2.5">
        <button type="button" onClick={onCancel} disabled={pending} className={studentSecondaryButtonClass}>
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={pending || !value.trim()}
          className={cn(
            'inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-6 text-sm font-semibold text-white',
            'transition-colors disabled:cursor-not-allowed disabled:opacity-55',
            kind === 'resolve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700',
          )}
        >
          <Icon className="size-4" aria-hidden />
          {pending ? copy.pending : copy.confirm}
        </button>
      </div>
    </div>
  );
}
