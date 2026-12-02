// Advisor-only End session button. Ending a chat means filing the consultation report, so the button just opens
// the appointment details on the Report & Rating tab; submitting the report there closes the session.
// Enabled only after at least one human message that does not contain @AI (the backend enforces the same rule).

import { CheckCircle } from '@phosphor-icons/react';
import type { AppointmentChatMessage } from '../../services/appointmentService';

const AI_MENTION_RE = /(?:^|\s)@AI\b/i;

export function hasHumanNonAiMessage(messages: readonly AppointmentChatMessage[]): boolean {
  return messages.some(
    (msg) => msg.senderRole !== 'AI' && msg.content.trim().length > 0 && !AI_MENTION_RE.test(msg.content),
  );
}

export function EndChatSessionButton({ canEnd, onEnd }: { canEnd: boolean; onEnd: () => void }) {
  return (
    <button
      type="button"
      disabled={!canEnd}
      title={canEnd ? 'Write the report to end this session' : 'Send at least one message without @AI before ending'}
      onClick={onEnd}
      className={
        'inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 ' +
        'text-[11px] font-semibold text-red-700 transition-colors hover:bg-red-100 ' +
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ' +
        'disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-page disabled:text-ink-subtle disabled:opacity-60'
      }
    >
      <CheckCircle className="size-3.5" aria-hidden />
      End session
    </button>
  );
}
