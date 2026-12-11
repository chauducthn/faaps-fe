// Chat bubbles of the student AI Advisor: the student's messages on the right in brand orange,
// the advisor's replies on the left as rendered Markdown. All surfaces use theme tokens so dark mode works.

import { ArrowClockwise, BookOpenText, WarningCircle as CircleAlert, FileX as FileWarning, Sparkle as Sparkles, ThumbsDown, ThumbsUp } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { UserAvatar } from '@/shared/components/common/UserAvatar';
import { useAuth } from '@/modules/auth/stores/useAuth';
import { useSendAiFeedback } from '../hooks/mutations/useAiStudentMutations';
import type { AiChatMessage, AiQuestionCategory } from '../types/ai-student';
import { ChatAttachments } from './ChatAttachments';
import { ChatMarkdown } from './ChatMarkdown';
import { ChatProposalCard } from './ChatProposalCard';

const CATEGORY_LABELS: Record<AiQuestionCategory, string> = {
  POLICY: 'Policy',
  COURSE_INFO: 'Course',
  STUDY_PLAN: 'Study Plan',
  GRADUATION: 'Graduation',
  UNSUPPORTED: 'Out of Scope',
  OTHER: 'General',
};

const timeOf = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay
    ? date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
};

function AssistantMeta({ message }: { message: AiChatMessage }) {
  const feedback = useSendAiFeedback(message.conversationId);

  return (
    <div className="mt-1 flex flex-wrap items-center gap-2 px-1">
      <span className="text-[11px] text-ink-subtle">{timeOf(message.createdAt)}</span>
      {message.questionCategory && message.questionCategory !== 'OTHER' && (
        <span className="inline-flex items-center rounded-sm bg-brand-soft px-1.5 py-0.5 text-[10px] font-medium text-brand-ink">
          {CATEGORY_LABELS[message.questionCategory] ?? message.questionCategory}
        </span>
      )}
      {typeof message.confidenceScore === 'number' && (
        <span className="text-[11px] text-ink-subtle">
          Confidence {Math.round(message.confidenceScore * 100)}%
        </span>
      )}
      <span className="ml-auto inline-flex items-center gap-0.5">
        <button
          type="button"
          disabled={feedback.isPending}
          aria-label="Helpful response"
          title="Helpful"
          onClick={() => feedback.mutate({ messageId: message.id, body: { wasHelpful: true } })}
          className={cn(
            'rounded-sm p-1 transition-colors hover:bg-surface-hover',
            message.wasHelpful === true ? 'text-emerald-600' : 'text-ink-subtle hover:text-emerald-600',
          )}
        >
          <ThumbsUp className="size-3.5" />
        </button>
        <button
          type="button"
          disabled={feedback.isPending}
          aria-label="Unhelpful response"
          title="Not helpful"
          onClick={() => feedback.mutate({ messageId: message.id, body: { wasHelpful: false } })}
          className={cn(
            'rounded-sm p-1 transition-colors hover:bg-surface-hover',
            message.wasHelpful === false ? 'text-red-600' : 'text-ink-subtle hover:text-red-600',
          )}
        >
          <ThumbsDown className="size-3.5" />
        </button>
      </span>
    </div>
  );
}

export function ChatBubble({ message, onRetry }: { message: AiChatMessage; onRetry?: () => void }) {
  const user = useAuth((state) => state.user);
  const isUser = message.sender === 'USER';

  if (isUser) {
    return (
      <div className="flex justify-end gap-2">
        <div className="flex min-w-0 max-w-[85%] flex-col items-end sm:max-w-[75%]">
          <div className="rounded-lg rounded-br-sm bg-brand px-3.5 py-2 text-sm leading-relaxed text-white">
            <p className="whitespace-pre-line break-words">{message.content.trim()}</p>
          </div>
          <p className="mt-1 px-1 text-[11px] text-ink-subtle">{timeOf(message.createdAt)}</p>
        </div>
        <UserAvatar
          name={user?.fullName}
          avatarUrl={user?.avatarUrl}
          className="size-7 shrink-0"
          textClassName="text-[11px] font-semibold"
        />
      </div>
    );
  }

  return (
    <div className="flex justify-start gap-2">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-white">
        <Sparkles className="size-3.5" weight="fill" />
      </span>
      <div className="min-w-0 max-w-[90%] sm:max-w-[80%]">
        <div className="rounded-lg rounded-tl-sm border border-line bg-white px-3.5 py-2.5">
          {message.isUnsupported && (
            <p className="mb-2 inline-flex items-center gap-1.5 rounded-sm bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-600/15">
              <CircleAlert className="size-3.5" />
              Question outside the supported scope
            </p>
          )}
          {message.isFallback && (
            <p className="mb-2 inline-flex items-center gap-1.5 rounded-sm bg-surface-page px-2 py-1 text-[11px] font-medium text-ink-secondary">
              <FileWarning className="size-3.5" />
              AI is unavailable, this is the fallback reply
            </p>
          )}
          {message.isFallback && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mb-2 ml-2 inline-flex items-center gap-1 rounded-sm px-2 py-1 text-[11px] font-semibold text-brand-ink transition-colors hover:bg-brand-soft"
            >
              <ArrowClockwise className="size-3.5" /> Try again
            </button>
          )}
          <ChatMarkdown content={message.content} />
          {message.proposal && <ChatProposalCard proposal={message.proposal} conversationId={message.conversationId} />}
          <ChatAttachments attachments={message.attachments} />

          {message.sources.length > 0 && (
            <details className="mt-2.5 rounded-md bg-surface-page px-2.5 py-2">
              <summary className="flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-ink-secondary">
                <BookOpenText className="size-3.5" />
                Sources ({message.sources.length})
              </summary>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {message.sources.map((s) => (
                  <li key={s.chunkId} className="text-[12px] leading-relaxed text-ink-muted">
                    <span className="font-semibold text-ink-primary">{s.documentTitle}</span>
                    {s.sectionTitle && <span> · {s.sectionTitle}</span>}
                    {s.quotedText && <span className="block italic">“{s.quotedText}”</span>}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
        <AssistantMeta message={message} />
      </div>
    </div>
  );
}

/** The student's message right after submitting, shown immediately while the advisor prepares a reply. */
export function PendingUserBubble({ content, fileName }: { content: string; fileName?: string }) {
  const user = useAuth((state) => state.user);
  const text = [fileName ? `[Attached: ${fileName}]` : null, content.trim() || null].filter(Boolean).join('\n');
  const sentAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    <div className="flex justify-end gap-2">
      <div className="flex min-w-0 max-w-[85%] flex-col items-end sm:max-w-[75%]">
        <div className="rounded-lg rounded-br-sm bg-brand px-3.5 py-2 text-sm leading-relaxed text-white">
          <p className="whitespace-pre-line break-words">{text}</p>
        </div>
        <p className="mt-1 px-1 text-[11px] tabular-nums text-ink-subtle">{sentAt}</p>
      </div>
      <UserAvatar
        name={user?.fullName}
        avatarUrl={user?.avatarUrl}
        className="size-7 shrink-0"
        textClassName="text-[11px] font-semibold"
      />
    </div>
  );
}

/** The advisor's answer while it is being written: Markdown so far, with a blinking caret. */
export function StreamingBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-start gap-2" aria-live="polite" aria-label="AI is responding">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-white">
        <Sparkles className="size-3.5" weight="fill" />
      </span>
      <div className="min-w-0 max-w-[90%] sm:max-w-[80%]">
        <div className="rounded-lg rounded-tl-sm border border-line bg-white px-3.5 py-2.5">
          <ChatMarkdown content={text} />
          <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-brand align-middle" aria-hidden />
        </div>
      </div>
    </div>
  );
}

/** "The advisor is typing" bubble with three bouncing dots. */
export function TypingBubble() {
  return (
    <div className="flex justify-start gap-2" aria-label="AI is responding">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-white">
        <Sparkles className="size-3.5" weight="fill" />
      </span>
      <div className="flex items-center gap-1.5 rounded-lg rounded-tl-sm border border-line bg-white px-3.5 py-3">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-1.5 animate-bounce rounded-full bg-brand"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
