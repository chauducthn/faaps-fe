import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ChatCircleDots, Checks, PaperPlaneTilt, Sparkle, X } from '@phosphor-icons/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserAvatar } from '@/shared/components/common/UserAvatar';
import { ChatMarkdown } from '@/modules/ai/components/ChatMarkdown';
import { cn } from '@/shared/lib/utils';
import { appointmentService, type AppointmentChatMessage } from '../../services/appointmentService';
import { appointmentChatKey, useAppointmentChannel } from '../../hooks/useAppointmentChannel';
import { EndChatSessionButton, hasHumanNonAiMessage } from './EndChatSessionButton';

const TYPING_PING_INTERVAL_MS = 2_000;
const TYPING_IDLE_STOP_MS = 2_500;
const GROUP_WINDOW_MS = 3 * 60_000;

function parseDate(iso: string): Date | null {
  const parsed = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T'));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatMessageTime(iso: string): string {
  const parsed = parseDate(iso);
  if (!parsed) return '';
  return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function dateDividerKey(iso: string): string {
  const parsed = parseDate(iso);
  if (!parsed) return '';
  return `${parsed.getFullYear()}-${parsed.getMonth()}-${parsed.getDate()}`;
}

function formatDateDivider(iso: string): string {
  const parsed = parseDate(iso);
  if (!parsed) return '';
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (parsed.toDateString() === today.toDateString()) return 'Today';
  if (parsed.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return parsed.toLocaleDateString([], { month: 'short', day: 'numeric', year: parsed.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
}

function sameSenderGroup(a: AppointmentChatMessage | null, b: AppointmentChatMessage | null): boolean {
  if (!a || !b) return false;
  if (a.senderRole !== b.senderRole || a.senderUserId !== b.senderUserId) return false;
  if (dateDividerKey(a.createdAt) !== dateDividerKey(b.createdAt)) return false;
  const ta = parseDate(a.createdAt)?.getTime();
  const tb = parseDate(b.createdAt)?.getTime();
  if (ta === undefined || tb === undefined) return true;
  return Math.abs(tb - ta) <= GROUP_WINDOW_MS;
}

function AiAvatar({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-white ring-1 ring-inset ring-brand/20',
        className,
      )}
      aria-hidden
    >
      <Sparkle className="size-4" />
    </span>
  );
}

function TypingDots({ tone = 'muted' }: { tone?: 'muted' | 'brand' }) {
  const dotClass = cn(
    'size-1.5 rounded-full motion-safe:animate-bounce',
    tone === 'brand' ? 'bg-brand' : 'bg-ink-muted',
  );
  return (
    <span className="inline-flex items-center gap-1 py-1" aria-hidden>
      <span className={cn(dotClass, '[animation-delay:0ms]')} />
      <span className={cn(dotClass, '[animation-delay:150ms]')} />
      <span className={cn(dotClass, '[animation-delay:300ms]')} />
    </span>
  );
}

/** Progressively reveals a newly arrived AI markdown reply for a smooth typing effect. */
function AnimatedAiMarkdown({ text, animate }: { text: string; animate: boolean }) {
  const [visibleLength, setVisibleLength] = useState(() => (animate ? 0 : text.length));

  useEffect(() => {
    if (!animate) {
      setVisibleLength(text.length);
      return;
    }
    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setVisibleLength(text.length);
      return;
    }
    setVisibleLength(0);
    const step = Math.max(3, Math.ceil(text.length / 45));
    const timer = window.setInterval(() => {
      setVisibleLength((prev) => {
        const next = prev + step;
        if (next >= text.length) {
          window.clearInterval(timer);
          return text.length;
        }
        return next;
      });
    }, 18);
    return () => window.clearInterval(timer);
  }, [text, animate]);

  const displayed = text.slice(0, visibleLength);
  const stillTyping = animate && visibleLength < text.length;

  return (
    <div className="min-w-0 flex-1 text-[13.5px] leading-relaxed">
      <ChatMarkdown content={displayed} />
      {stillTyping ? (
        <span className="ml-0.5 inline-block h-3.5 w-1.5 align-middle bg-brand motion-safe:animate-pulse" aria-hidden />
      ) : null}
    </div>
  );
}

function renderMessageContent(text: string) {
  const parts = text.split(/(@AI\b)/gi);
  if (parts.length === 1) return text;
  return parts.map((part, idx) =>
    /^@AI$/i.test(part) ? (
      <span
        key={idx}
        className="rounded-sm bg-brand/15 px-1 py-0.5 font-semibold text-brand-ink"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

function MessageRow({
  message,
  isSelf,
  isFirstInGroup,
  isLastInGroup,
  animateAi,
}: {
  message: AppointmentChatMessage;
  isSelf: boolean;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  animateAi: boolean;
}) {
  const isAi = message.senderRole === 'AI';
  const senderLabel = isAi ? 'AI · shared reply' : message.senderName ?? message.senderRole.toLowerCase();
  const timeLabel = formatMessageTime(message.createdAt);

  return (
    <div
      className={cn(
        'flex items-end gap-2',
        isSelf ? 'justify-end' : 'justify-start',
        isFirstInGroup ? 'mt-2.5' : 'mt-0.5',
      )}
    >
      {!isSelf && (
        isLastInGroup ? (
          isAi ? (
            <AiAvatar />
          ) : (
            <UserAvatar
              name={message.senderName ?? message.senderRole}
              avatarUrl={message.senderAvatarUrl}
              className="size-8 text-xs"
            />
          )
        ) : (
          <span className="w-8 shrink-0" aria-hidden />
        )
      )}

      <article
        className={cn(
          'max-w-[78%] rounded-lg px-3 py-1.5 shadow-2xs',
          isSelf
            ? cn(
                'border border-brand/20 bg-brand-soft text-ink-primary',
                isLastInGroup && 'rounded-br-xs',
              )
            : isAi
              ? cn(
                  'border border-brand/30 border-l-2 border-l-brand bg-white text-ink-primary',
                  isLastInGroup && 'rounded-bl-xs',
                )
              : cn(
                  'border border-line bg-white text-ink-primary',
                  isLastInGroup && 'rounded-bl-xs',
                ),
        )}
      >
        {!isSelf && isFirstInGroup && (
          <p className={cn('mb-0.5 flex items-center gap-1 text-xs font-semibold', isAi ? 'text-brand' : 'text-brand-ink')}>
            {isAi && <Sparkle className="size-3 shrink-0" aria-hidden />}
            <span className="truncate">{senderLabel}</span>
          </p>
        )}

        {isAi ? (
          <div className="space-y-1.5">
            <AnimatedAiMarkdown text={message.content} animate={animateAi} />
            {timeLabel && (
              <div className="flex justify-end">
                <span className="inline-flex items-center gap-0.5 text-[10px] leading-none tabular-nums text-ink-subtle">
                  <time>{timeLabel}</time>
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-end gap-x-2">
            <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-[13.5px] leading-snug">
              {renderMessageContent(message.content)}
            </p>
            {timeLabel && (
              <span
                className={cn(
                  'ml-auto inline-flex shrink-0 items-center gap-0.5 self-end pt-0.5 text-[10px] leading-none tabular-nums',
                  isSelf ? 'text-brand-ink/75' : 'text-ink-subtle',
                )}
              >
                <time>{timeLabel}</time>
                {isSelf && <Checks className="size-3 text-brand" aria-hidden />}
              </span>
            )}
          </div>
        )}
      </article>
    </div>
  );
}

export function AppointmentChatPanel({
  appointmentId,
  role,
  readOnly = false,
  disabled = false,
  disabledReason,
  className,
  onSessionEnded,
  onEndSession,
}: {
  appointmentId: string;
  role: 'student' | 'advisor';
  readOnly?: boolean;
  disabled?: boolean;
  disabledReason?: string | null;
  className?: string;
  /** Fired when this session ends (own End click or a session_ended event) with its final status. */
  onSessionEnded?: (status?: string) => void;
  /** Advisor only: opens the report, whose submission ends the session. Without it no End button is shown. */
  onEndSession?: () => void;
}) {
  const [content, setContent] = useState('');
  const [aiTagged, setAiTagged] = useState(false);
  const [mentionDismissed, setMentionDismissed] = useState(false);
  const [pendingAiReply, setPendingAiReply] = useState(false);
  const [animatedAiId, setAnimatedAiId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const bottom = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastTypingPingAt = useRef(0);
  const idleStopTimer = useRef<number | null>(null);
  const pendingAiTimer = useRef<number | null>(null);
  const lastKnownAiId = useRef<string | null>(null);
  const isSendingTyping = useRef(false);
  // Synchronous lock: two Enter keydowns can land before React re-renders with send.isPending.
  const sendLock = useRef(false);

  const mentionMatch = !disabled && !readOnly && !aiTagged ? content.match(/(?:^|\s)(@([a-zA-Z]*))$/) : null;
  const mentionQuery = mentionMatch ? mentionMatch[2] : null;
  const showMentionMenu =
    !mentionDismissed && mentionQuery !== null && 'ai'.startsWith(mentionQuery.toLowerCase());

  const insertAiMention = () => {
    if (!mentionMatch) return;
    const token = mentionMatch[1];
    const startIdx = content.length - token.length;
    const nextValue = content.slice(0, startIdx).trimEnd();
    setAiTagged(true);
    setMentionDismissed(false);
    handleInputChange(nextValue);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const {
    connected,
    aiTyping: socketAiTyping,
    streamingAiMessage: socketStreamingAi,
    typingUser: socketTypingUser,
    latestAiMessageId,
  } = useAppointmentChannel(readOnly ? null : appointmentId, onSessionEnded);
  const statusQuery = useQuery({
    queryKey: ['appointment-chat-status', appointmentId, role],
    queryFn: () => appointmentService.getChatStatus(appointmentId, role),
    enabled: !readOnly && !connected,
    refetchInterval: 1000,
    retry: false,
  });
  const typingUser = socketTypingUser ?? (!connected ? statusQuery.data?.typingUser ?? null : null);
  const streamingAiMessage = socketStreamingAi ?? (!connected ? statusQuery.data?.streamingAiMessage ?? null : null);
  const query = useQuery({
    queryKey: appointmentChatKey(appointmentId),
    queryFn: () => appointmentService.getChatMessages(appointmentId, role),
    refetchInterval: connected ? false : pendingAiReply || statusQuery.data?.aiTyping || Boolean(streamingAiMessage) ? 1000 : 2500,
  });
  const messages = query.data ?? [];
  const lastMessage = messages.length > 0 ? messages[messages.length - 1] : null;
  const lastMessageTime = lastMessage ? parseDate(lastMessage.createdAt)?.getTime() ?? null : null;
  const awaitingAiFromLatest =
    !!lastMessage &&
    lastMessage.senderRole !== 'AI' &&
    /(?:^|\s)@AI\b/i.test(lastMessage.content) &&
    lastMessageTime !== null &&
    Date.now() - lastMessageTime <= 60_000;
  const isStreamingAi = Boolean(streamingAiMessage);
  const polledAiTyping = !connected && Boolean(statusQuery.data?.aiTyping);
  const aiTyping = !isStreamingAi && (socketAiTyping || polledAiTyping || pendingAiReply || awaitingAiFromLatest);

  const stopTyping = () => {
    if (idleStopTimer.current !== null) {
      window.clearTimeout(idleStopTimer.current);
      idleStopTimer.current = null;
    }
    if (isSendingTyping.current) {
      isSendingTyping.current = false;
      void appointmentService.sendTypingStatus(appointmentId, role, false);
    }
  };

  useEffect(() => {
    setPendingAiReply(false);
    setAnimatedAiId(null);
    lastKnownAiId.current = null;
    return () => {
      stopTyping();
      if (pendingAiTimer.current !== null) {
        window.clearTimeout(pendingAiTimer.current);
        pendingAiTimer.current = null;
      }
    };
  }, [appointmentId, role]);

  useEffect(() => {
    if (streamingAiMessage && pendingAiReply) {
      setPendingAiReply(false);
      if (pendingAiTimer.current !== null) {
        window.clearTimeout(pendingAiTimer.current);
        pendingAiTimer.current = null;
      }
    }
  }, [streamingAiMessage, pendingAiReply]);

  useEffect(() => {
    const aiMessages = (query.data ?? []).filter((m) => m.senderRole === 'AI');
    const newestAi = aiMessages[aiMessages.length - 1] ?? null;
    if (!newestAi) return;
    if ((pendingAiReply || lastKnownAiId.current !== null) && newestAi.id !== lastKnownAiId.current) {
      setPendingAiReply(false);
      if (!connected) {
        setAnimatedAiId(newestAi.id);
      }
      if (pendingAiTimer.current !== null) {
        window.clearTimeout(pendingAiTimer.current);
        pendingAiTimer.current = null;
      }
    }
    lastKnownAiId.current = newestAi.id;
  }, [query.data, pendingAiReply, connected]);

  const send = useMutation({
    onSettled: () => {
      sendLock.current = false;
    },
    mutationFn: () => {
      const trimmed = content.trim();
      const outgoing = aiTagged ? `@AI ${trimmed}` : trimmed;
      return appointmentService.sendChatMessage(appointmentId, role, outgoing);
    },
    onSuccess: (message) => {
      stopTyping();
      queryClient.setQueryData(appointmentChatKey(appointmentId), (current: typeof query.data = []) =>
        current.some((item) => item.id === message.id) ? current : [...current, message],
      );
      if (/(?:^|\s)@AI\b/i.test(message.content)) {
        setPendingAiReply(true);
        if (pendingAiTimer.current !== null) window.clearTimeout(pendingAiTimer.current);
        pendingAiTimer.current = window.setTimeout(() => setPendingAiReply(false), 60_000);
      }
      setContent('');
      setAiTagged(false);
    },
  });

  const handleInputChange = (nextValue: string) => {
    setContent(nextValue);
    setMentionDismissed(false);
    if (disabled || readOnly) return;
    if (!nextValue.trim()) {
      stopTyping();
      return;
    }
    const now = Date.now();
    if (!isSendingTyping.current || now - lastTypingPingAt.current >= TYPING_PING_INTERVAL_MS) {
      isSendingTyping.current = true;
      lastTypingPingAt.current = now;
      void appointmentService.sendTypingStatus(appointmentId, role, true);
    }
    if (idleStopTimer.current !== null) window.clearTimeout(idleStopTimer.current);
    idleStopTimer.current = window.setTimeout(stopTyping, TYPING_IDLE_STOP_MS);
  };

  const submitMessage = () => {
    if (disabled || !content.trim() || send.isPending || sendLock.current) return;
    sendLock.current = true;
    send.mutate();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (showMentionMenu) {
      if (event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey)) {
        event.preventDefault();
        insertAiMention();
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        setMentionDismissed(true);
        return;
      }
    }
    if (
      event.key === 'Backspace' &&
      aiTagged &&
      event.currentTarget.selectionStart === 0 &&
      event.currentTarget.selectionEnd === 0
    ) {
      event.preventDefault();
      setAiTagged(false);
      return;
    }
    // While an IME (e.g. Vietnamese Telex) is composing, Enter confirms the composition, not the message.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submitMessage();
    }
  };

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [query.data?.length, aiTyping, streamingAiMessage?.content, typingUser]);

  const selfRole = role.toUpperCase();
  const counterpartMsg = [...messages].reverse().find((m) => m.senderRole !== selfRole && m.senderRole !== 'AI');
  const counterpartName = typingUser?.senderName ?? counterpartMsg?.senderName ?? null;
  const counterpartAvatar = typingUser?.senderAvatarUrl ?? counterpartMsg?.senderAvatarUrl ?? null;

  const headerStatus = readOnly
    ? 'read-only archive'
    : typingUser
      ? `${typingUser.senderName ?? typingUser.senderRole.toLowerCase()} is typing…`
      : aiTyping || isStreamingAi
        ? 'AI is answering…'
        : 'Online';

  return (
    <section className={cn('flex min-h-64 flex-col overflow-hidden rounded-lg border border-line bg-white', className)}>
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line-soft bg-white px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {counterpartName ? (
            <UserAvatar name={counterpartName} avatarUrl={counterpartAvatar} className="size-9 text-xs" />
          ) : (
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
              <ChatCircleDots className="size-4.5" aria-hidden />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold leading-tight text-ink-primary">
              {counterpartName ?? 'Appointment chat'}
            </h3>
            <p
              className={cn(
                'mt-0.5 flex items-center gap-1.5 truncate text-xs leading-tight',
                typingUser || aiTyping || isStreamingAi
                  ? 'font-medium text-brand'
                  : !readOnly
                    ? 'text-emerald-700'
                    : 'text-ink-muted',
              )}
            >
              {!readOnly && !typingUser && !aiTyping && !isStreamingAi && (
                <span
                  className="size-1.5 shrink-0 rounded-full bg-emerald-500"
                  aria-hidden
                />
              )}
              <span className="truncate">{headerStatus}</span>
            </p>
          </div>
        </div>

        {role === 'advisor' && onEndSession && !readOnly && !disabled && (
          <div className="flex shrink-0 items-center gap-1.5">
            <EndChatSessionButton canEnd={hasHumanNonAiMessage(messages)} onEnd={onEndSession} />
          </div>
        )}
      </header>

      <div className="flex min-h-40 flex-1 flex-col overflow-y-auto bg-surface-page px-3.5 py-3" aria-live="polite">
        {query.isLoading && <p className="my-auto text-center text-xs text-ink-muted">Loading messages…</p>}
        {query.isError && <p role="alert" className="my-auto text-center text-xs text-red-600">Could not load the appointment chat.</p>}
        {!query.isLoading && !query.isError && messages.length === 0 && (
          <div className="my-auto flex flex-col items-center gap-1.5 py-6 text-center">
            <span className="inline-flex size-10 items-center justify-center rounded-full bg-white text-ink-subtle ring-1 ring-inset ring-line">
              <ChatCircleDots className="size-5" aria-hidden />
            </span>
            <p className="text-xs font-medium text-ink-secondary">No messages yet.</p>
            <p className="max-w-[260px] text-[11px] text-ink-subtle">
              Messages appear here in real time. Mention @AI anytime to ask the shared assistant.
            </p>
          </div>
        )}

        {messages.map((message, index) => {
          const prev = index > 0 ? messages[index - 1] : null;
          const next = index < messages.length - 1 ? messages[index + 1] : null;
          const showDateDivider = !prev || dateDividerKey(prev.createdAt) !== dateDividerKey(message.createdAt);
          const dateLabel = showDateDivider ? formatDateDivider(message.createdAt) : '';
          const isFirstInGroup = !sameSenderGroup(prev, message);
          const isLastInGroup = !sameSenderGroup(message, next);

          return (
            <div key={message.id}>
              {showDateDivider && dateLabel && (
                <div className="my-2 flex justify-center">
                  <span className="rounded-sm bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-ink-muted ring-1 ring-inset ring-line">
                    {dateLabel}
                  </span>
                </div>
              )}
              <MessageRow
                message={message}
                isSelf={message.senderRole === selfRole}
                isFirstInGroup={isFirstInGroup}
                isLastInGroup={isLastInGroup}
                animateAi={message.senderRole === 'AI' && (message.id === latestAiMessageId || message.id === animatedAiId)}
              />
            </div>
          );
        })}

        {typingUser && (
          <div role="status" className="mt-2.5 flex items-end gap-2">
            <UserAvatar
              name={typingUser.senderName ?? typingUser.senderRole}
              avatarUrl={typingUser.senderAvatarUrl}
              className="size-8 text-xs"
            />
            <div className="rounded-lg rounded-bl-xs border border-line bg-white px-3 py-1.5 shadow-2xs">
              <p className="text-xs font-semibold text-brand-ink">
                {typingUser.senderName ?? typingUser.senderRole.toLowerCase()} is typing
              </p>
              <TypingDots />
            </div>
          </div>
        )}

        {streamingAiMessage && (
          <div role="status" className="mt-2.5 flex items-end gap-2">
            <AiAvatar />
            <article className="max-w-[78%] rounded-lg rounded-bl-xs border border-brand/30 border-l-2 border-l-brand bg-white px-3 py-2 text-ink-primary shadow-2xs">
              <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-brand">
                <Sparkle className="size-3 shrink-0" aria-hidden />
                <span>AI · shared reply</span>
              </p>
              <div className="text-[13.5px] leading-relaxed">
                <ChatMarkdown content={streamingAiMessage.content} />
                <span
                  className="ml-0.5 inline-block h-3.5 w-1.5 align-middle bg-brand motion-safe:animate-pulse"
                  aria-hidden
                />
              </div>
            </article>
          </div>
        )}

        {aiTyping && (
          <div role="status" className="mt-2.5 flex items-end gap-2">
            <AiAvatar />
            <div className="rounded-lg rounded-bl-xs border border-brand/30 border-l-2 border-l-brand bg-white px-3 py-1.5 shadow-2xs">
              <p className="flex items-center gap-1 text-xs font-semibold text-brand">
                <Sparkle className="size-3" aria-hidden />
                AI is answering…
              </p>
              <TypingDots tone="brand" />
            </div>
          </div>
        )}

        <div ref={bottom} />
      </div>

      {readOnly ? (
        <p className="border-t border-line-soft bg-white px-4 py-2.5 text-center text-xs text-ink-muted">
          This appointment chat is read-only.
        </p>
      ) : (
        <div className="relative shrink-0 border-t border-line-soft bg-white">
          {showMentionMenu && (
            <div
              role="listbox"
              aria-label="Mention suggestions"
              className="absolute right-3 bottom-full left-3 z-20 mb-1.5 overflow-hidden rounded-lg border border-line bg-white p-1 shadow-md"
            >
              <button
                type="button"
                role="option"
                aria-selected="true"
                onMouseDown={(event) => event.preventDefault()}
                onClick={insertAiMention}
                className="flex w-full items-center gap-2.5 rounded-md bg-brand-soft/60 px-2.5 py-2 text-left transition-colors hover:bg-brand-soft"
              >
                <AiAvatar className="size-8" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-primary">
                    <span>AI Assistant</span>
                    <span className="rounded-sm bg-brand/15 px-1.5 py-0.5 text-[10px] font-semibold text-brand-ink">
                      @AI
                    </span>
                  </p>
                  <p className="truncate text-[11px] text-ink-muted">
                    Ask the shared academic advising assistant in this chat
                  </p>
                </div>
                <span className="hidden shrink-0 rounded-sm border border-line bg-white px-1.5 py-0.5 text-[10px] font-medium text-ink-subtle sm:inline">
                  Enter
                </span>
              </button>
            </div>
          )}

          {disabled && disabledReason && (
            <p role="status" className="border-b border-line-soft bg-surface-page px-4 py-2 text-center text-xs text-ink-muted">
              {disabledReason}
            </p>
          )}
          <form
            className="flex items-end gap-2 px-3 py-2.5"
            onSubmit={(event) => {
              event.preventDefault();
              submitMessage();
            }}
          >
            <div
              className={cn(
                'flex min-h-9 min-w-0 flex-1 flex-wrap items-center gap-1.5 rounded-md border border-line bg-surface-page px-2.5 py-1.5 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15',
                disabled && 'cursor-not-allowed opacity-70',
              )}
              onClick={() => {
                if (!disabled) inputRef.current?.focus();
              }}
            >
              {aiTagged && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-sm bg-brand-soft px-1.5 py-0.5 text-xs font-semibold text-brand-ink ring-1 ring-inset ring-brand/30">
                  <Sparkle className="size-3 text-brand" aria-hidden />
                  <span>@AI</span>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={(event) => {
                      event.stopPropagation();
                      setAiTagged(false);
                      inputRef.current?.focus();
                    }}
                    aria-label="Remove @AI tag"
                    className="ml-0.5 inline-flex size-3.5 items-center justify-center rounded-xs text-brand-ink/70 transition-colors hover:bg-brand/15 hover:text-brand-ink"
                  >
                    <X className="size-2.5" aria-hidden />
                  </button>
                </span>
              )}
              <textarea
                ref={inputRef}
                rows={1}
                value={content}
                onChange={(event) => handleInputChange(event.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={stopTyping}
                maxLength={4000}
                disabled={disabled}
                aria-label="Appointment chat message"
                placeholder={
                  disabled
                    ? 'Chat is currently disabled'
                    : aiTagged
                      ? 'Ask AI Assistant…'
                      : 'Write a message…'
                }
                className="max-h-28 min-w-[120px] flex-1 resize-none bg-transparent py-0.5 text-sm leading-5 text-ink-primary placeholder:text-ink-subtle focus:outline-none disabled:cursor-not-allowed"
              />
            </div>
            <button
              type="submit"
              disabled={disabled || !content.trim() || send.isPending}
              aria-label="Send message"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-subtle"
            >
              <PaperPlaneTilt className="size-4" aria-hidden />
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
