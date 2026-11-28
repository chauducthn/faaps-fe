// Footer of a ticket that cannot be replied to: claim a pending ticket, or the closed notice.

import { CheckCircle, Hand, Prohibit } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { studentPrimaryButtonClass } from '@/shared/components/learning/studentStyles';
import type { AdvisingRequestStatus } from '../../types/advising';

export function TicketClaimBar({ claiming, onClaim }: { claiming: boolean; onClaim: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white p-5 sm:px-6">
      <p className="text-sm font-medium text-ink-muted">
        This request is waiting in the queue — any advisor can pick it up.
      </p>
      <button type="button" onClick={onClaim} disabled={claiming} className={studentPrimaryButtonClass}>
        <Hand className="size-4" aria-hidden />
        {claiming ? 'Claiming…' : 'Claim Request'}
      </button>
    </div>
  );
}

export function TicketClosedBar({ status }: { status: AdvisingRequestStatus }) {
  const rejected = status === 'REJECTED';
  return (
    <div className="border-t border-line bg-white p-5 sm:px-6">
      <InlineAlert tone={rejected ? 'error' : 'neutral'} role="status">
        <span className="flex items-center gap-2">
          {rejected ? (
            <Prohibit className="size-4 shrink-0" aria-hidden />
          ) : (
            <CheckCircle className="size-4 shrink-0" aria-hidden />
          )}
          {rejected
            ? 'This request was rejected — no further replies.'
            : 'This request is closed — no further replies.'}
        </span>
      </InlineAlert>
    </div>
  );
}
