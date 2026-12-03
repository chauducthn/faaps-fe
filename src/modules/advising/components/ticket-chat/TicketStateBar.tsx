// Closed-state notice banner for AdvisorRequestDetailModal.

import { CheckCircle, Prohibit } from '@phosphor-icons/react';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import type { AdvisingRequestStatus } from '../../types/advising';

export function TicketClosedBar({ status }: { status: AdvisingRequestStatus }) {
  const rejected = status === 'REJECTED';
  return (
    <div className="border-t border-line bg-white px-5 py-3.5 sm:px-6">
      <InlineAlert tone={rejected ? 'error' : 'neutral'} role="status">
        <span className="flex items-center gap-2">
          {rejected ? (
            <Prohibit className="size-4 shrink-0" aria-hidden />
          ) : (
            <CheckCircle className="size-4 shrink-0" aria-hidden />
          )}
          {rejected
            ? 'This ticket was rejected and closed.'
            : 'This ticket has been answered and closed.'}
        </span>
      </InlineAlert>
    </div>
  );
}
