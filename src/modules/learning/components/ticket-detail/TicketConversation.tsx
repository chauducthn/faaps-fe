// The ticket thread as the student sees it; a pending ticket shows a waiting notice instead.

import { cn } from '@/shared/lib/utils';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import type { AdvisingMessage } from '../../../advising/types/advising';
import { formatDateTime } from './ticketFormat';

interface TicketConversationProps {
  pending: boolean;
  messages: AdvisingMessage[];
  currentUserId: string | undefined;
}

export function TicketConversation({ pending, messages, currentUserId }: TicketConversationProps) {
  if (pending) {
    return (
      <InlineAlert tone="info" title="Your request is in the queue">
        <span className="block">
          An advisor will get back to you as soon as possible. You will be notified as soon as an advisor
          claims this request.
        </span>
      </InlineAlert>
    );
  }

  return (
    <section>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
        Conversation with the advisor
      </p>
      {messages.length === 0 ? (
        <p className="mt-2 text-[13px] text-ink-muted">
          No messages yet — you can send your first question to the advisor.
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {messages.map((message) => {
            const mine = message.senderId === currentUserId;
            return (
              <li key={message.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
                <div
                  className={cn(
                    'max-w-[85%] rounded-lg px-3.5 py-2 text-sm',
                    mine ? 'bg-brand text-white' : 'bg-surface-page text-ink-primary',
                  )}
                >
                  <p className="whitespace-pre-wrap break-words">{message.content}</p>
                </div>
                <p className="mt-0.5 text-[11px] text-ink-subtle">
                  {mine ? 'You' : message.senderName} · {formatDateTime(message.createdAt)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
