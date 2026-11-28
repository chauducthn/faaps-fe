// src/components/ai/ChatBubble.tsx
// Bong bóng chat trực quan cho khung Chat AI phía sinh viên.
// USER: căn phải, nền cam thương hiệu. ASSISTANT: căn trái, nền trắng + viền.

import { useState } from 'react';
import { BookOpenText, WarningCircle as CircleAlert, FileX as FileWarning, Sparkle as Sparkles, ThumbsDown, ThumbsUp } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { UserAvatar } from '@/shared/components/common/UserAvatar';
import { useAuth } from '@/modules/auth/stores/useAuth';
import { useSendAiFeedback } from '../hooks/mutations/useAiStudentMutations';
import type { AiChatMessage, AiQuestionCategory } from '../types/ai-student';

const CATEGORY_LABELS: Record<AiQuestionCategory, string> = {
  POLICY: 'Policy',
  COURSE_INFO: 'Course',
  STUDY_PLAN: 'Study Plan',
  GRADUATION: 'Graduation',
  UNSUPPORTED: 'Out of Scope',
  OTHER: 'Chung',
};

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

function AssistantMeta({ message }: { message: AiChatMessage }) {
  const [conversationId] = useState(message.conversationId);
  const feedback = useSendAiFeedback(conversationId);

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      {message.questionCategory && (
        <span className="inline-flex items-center rounded-sm bg-brand-soft px-2 py-0.5 text-[10px] font-medium text-brand-ink ring-1 ring-inset ring-brand/20">
          {CATEGORY_LABELS[message.questionCategory]}
        </span>
      )}
      {typeof message.confidenceScore === 'number' && (
        <span className="text-[11px] text-ink-subtle">
          Confidence {Math.round(message.confidenceScore * 100)}%
        </span>
      )}
      {message.isFallback && <span className="text-[11px] text-ink-subtle">Assistant unavailable</span>}
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          disabled={feedback.isPending}
          aria-label="Helpful response"
          title="Helpful"
          onClick={() => feedback.mutate({ messageId: message.id, body: { wasHelpful: true } })}
          className={cn(
            'rounded-sm p-1.5 transition-colors hover:bg-emerald-50',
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
            'rounded-sm p-1.5 transition-colors hover:bg-red-50',
            message.wasHelpful === false ? 'text-red-600' : 'text-ink-subtle hover:text-red-600',
          )}
        >
          <ThumbsDown className="size-3.5" />
        </button>
      </span>
    </div>
  );
}

export function ChatBubble({ message }: { message: AiChatMessage }) {
  const user = useAuth((state) => state.user);
  const isUser = message.sender === 'USER';

  if (isUser) {
    return (
      <div className="flex justify-end gap-2.5">
        <div className="max-w-[85%] sm:max-w-[75%]">
          <div className="rounded-lg rounded-br-sm bg-brand px-4 py-2.5 text-sm leading-relaxed text-white">
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
          <p className="mt-1 text-right text-[11px] text-ink-subtle">{timeOf(message.createdAt)}</p>
        </div>
        <UserAvatar
          name={user?.fullName}
          avatarUrl={user?.avatarUrl}
          className="mt-0.5 size-8 shrink-0"
          textClassName="text-xs font-semibold"
        />
      </div>
    );
  }

  return (
    <div className="flex justify-start gap-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-2xs">
        <Sparkles className="size-4" />
      </span>
      <div className="min-w-0 max-w-[85%] sm:max-w-[75%]">
        <div className="rounded-lg rounded-bl-sm border border-line bg-white px-4 py-2.5">
          {message.isUnsupported && (
            <p className="mb-1.5 inline-flex items-center gap-1.5 rounded-sm bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-600/15">
              <CircleAlert className="size-3.5" />
              Question outside the supported scope
            </p>
          )}
          {message.isFallback && (
            <p className="mb-1.5 inline-flex items-center gap-1.5 rounded-sm bg-surface-page px-2 py-1 text-[11px] font-medium text-ink-secondary ring-1 ring-inset ring-line">
              <FileWarning className="size-3.5" />
              Fallback response (AI service is busy)
            </p>
          )}
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-primary">
            {message.content}
          </p>

          {message.sources.length > 0 && (
            <details className="mt-2 rounded-md bg-surface-page px-2.5 py-2">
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

          <AssistantMeta message={message} />
        </div>
        <p className="mt-1 text-[11px] text-ink-subtle">{timeOf(message.createdAt)}</p>
      </div>
    </div>
  );
}

/** Bong bóng "AI đang trả lời..." — 3 chấm nhảy. */
export function TypingBubble() {
  return (
    <div className="flex justify-start gap-2.5" aria-label="AI is responding">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-2xs">
        <Sparkles className="size-4" />
      </span>
      <div className="flex items-center gap-1.5 rounded-lg rounded-bl-sm border border-line bg-white px-4 py-3">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-2 animate-bounce rounded-full bg-brand"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
