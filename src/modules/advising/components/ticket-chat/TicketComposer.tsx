// Reply composer of an in-progress ticket, with Reject (holder only), Resolve and Send.

import { CheckCircle, PaperPlaneTilt, Prohibit } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { MAX_TICKET_MESSAGE, type TicketDecision } from '../../hooks/useAdvisorTicket';
import { TEXTAREA_CLASS } from './TicketDecisionPanel';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { studentEyebrowClass, studentPrimaryButtonClass } from '@/shared/components/learning/studentStyles';

const TOGGLE =
  'inline-flex h-9 items-center gap-1.5 rounded-md border px-4 text-sm font-semibold transition-colors';

interface TicketComposerProps {
  isMine: boolean;
  advisorName: string | null | undefined;
  value: string;
  error: string;
  sending: boolean;
  decision: TicketDecision | null;
  onChange: (value: string) => void;
  onSend: () => void;
  onToggleDecision: (kind: TicketDecision) => void;
}

export function TicketComposer(props: TicketComposerProps) {
  const { isMine, advisorName, value, error, sending, decision, onChange, onSend, onToggleDecision } = props;
  return (
    <>
      {!isMine && (
        <div className="border-t border-line bg-white px-5 pt-5 sm:px-6">
          <InlineAlert tone="warning" role="status">
            <span className="flex items-center gap-2">
              <CheckCircle className="size-4 shrink-0" aria-hidden />
              {advisorName ?? 'Another advisor'} is handling this request — you can reply here too.
            </span>
          </InlineAlert>
        </div>
      )}
      <div className="border-t border-line bg-white p-5 sm:px-6">
        <label htmlFor="advisor-reply" className={studentEyebrowClass}>
          Reply to student
        </label>
        <textarea
          id="advisor-reply"
          rows={3}
          maxLength={MAX_TICKET_MESSAGE}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          placeholder="Write a reply to the student..."
          className={TEXTAREA_CLASS}
        />
        {error && <p className="mt-1 text-[12px] font-semibold text-red-600">{error}</p>}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {isMine && (
              <button
                type="button"
                onClick={() => onToggleDecision('reject')}
                aria-expanded={decision === 'reject'}
                aria-controls="advisor-reject-panel"
                className={cn(
                  TOGGLE,
                  decision === 'reject'
                    ? 'border-red-600 bg-red-600 text-white hover:bg-red-700'
                    : 'border-red-300 bg-white text-red-600 hover:border-red-400 hover:bg-red-50',
                )}
              >
                <Prohibit className="size-4" aria-hidden /> Reject Request
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleDecision('resolve')}
              aria-expanded={decision === 'resolve'}
              aria-controls="advisor-resolve-panel"
              className={cn(
                TOGGLE,
                decision === 'resolve'
                  ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border-emerald-300 bg-white text-emerald-700 hover:border-emerald-400 hover:bg-emerald-50',
              )}
            >
              <CheckCircle className="size-4" aria-hidden /> Resolve Request
            </button>
          </div>
          <button
            type="button"
            onClick={onSend}
            disabled={sending || !value.trim()}
            className={studentPrimaryButtonClass}
          >
            <PaperPlaneTilt className="size-4" aria-hidden />
            {sending ? 'Sending…' : 'Send'}
          </button>
        </div>
      </div>
    </>
  );
}
