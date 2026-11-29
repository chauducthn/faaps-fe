// Advisor Assistant chat, shown in the slide-over drawer opened from the student header: past chats in an
// overlay list, starter prompts, the message thread and the composer.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ClockCounterClockwise, NotePencil, UploadSimple, X } from '@phosphor-icons/react';
import { useAdvisorDrawer } from '../stores/useAdvisorDrawer';
import { STUDENT_NAV_SECTIONS } from '@/shared/components/layout/learning/StudentSidebar';
import { cn } from '@/shared/lib/utils';
import { useAuth } from '@/modules/auth/stores/useAuth';
import { useMyProfile, useMyProgress } from '@/modules/learning/hooks/queries/useStudentQueries';
import { useAiConversations, useAiMessages } from '../hooks/queries/useAiStudentQueries';
import { useCreateAiConversation, useDeleteAiConversation, useSendAiMessage } from '../hooks/mutations/useAiStudentMutations';
import { ChatBubble, PendingUserBubble, StreamingBubble, TypingBubble } from './ChatBubble';
import { ChatComposer } from './ChatComposer';
import { ChatHistoryMenu } from './ChatHistoryMenu';
import { ChatWelcomeState, type StudentContextSummary } from './ChatWelcomeState';

const ICON_BUTTON =
  'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-ink-subtle transition-colors ' +
  'hover:bg-line-soft hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ' +
  'disabled:opacity-50';

/** "Study Journey (/student/study-journey)": the page the student has open, sent with each message. */
function pageLabel(pathname: string): string {
  let label: string | undefined;
  let best = -1;
  for (const section of STUDENT_NAV_SECTIONS) {
    for (const item of section.items) {
      if (item.to && (pathname === item.to || pathname.startsWith(`${item.to}/`)) && item.to.length > best) {
        label = item.label;
        best = item.to.length;
      }
    }
  }
  return label ? `${label} (${pathname})` : pathname;
}

export function ChatPanel({
  activeId,
  onSelect,
  onClose,
}: {
  activeId: string | null;
  onSelect: (id: string | null) => void;
  onClose: () => void;
}) {
  const { pathname } = useLocation();
  const user = useAuth((s) => s.user);
  const profileQuery = useMyProfile();
  const progressQuery = useMyProgress();
  const conversationsQuery = useAiConversations();
  const messagesQuery = useAiMessages(activeId);
  const createConversation = useCreateAiConversation();
  const sendMessage = useSendAiMessage(activeId);
  const deleteConversation = useDeleteAiConversation();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const draftingNew = useAdvisorDrawer((s) => s.draftingNew);
  const startNewChat = useAdvisorDrawer((s) => s.startNewChat);

  const [draft, setDraft] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // A chat without messages (e.g. left over from before chats were created lazily) is not history.
  const conversations = (conversationsQuery.data ?? []).filter((c) => c.messageCount > 0 || c.id === activeId);
  const messages = messagesQuery.data ?? [];
  const activeConversation = conversations.find((c) => c.id === activeId);

  const profile = profileQuery.data;
  const progress = progressQuery.data;
  const creditsEarned = progress?.earnedCredits ?? profile?.totalCreditsEarned ?? null;
  const gpa = profile?.currentGpa ?? null;
  const hasCurriculum = !!(profile?.majorCode || profile?.curriculumVersionId);
  const hasTranscript = (creditsEarned ?? 0) > 0 || (gpa != null && gpa > 0);

  const studentContext: StudentContextSummary = {
    majorCode: profile?.majorCode,
    cohort: profile?.cohort,
    gpa,
    creditsEarned,
    hasCurriculum,
    hasTranscript,
    isLoading: profileQuery.isLoading,
  };

  // Opening the assistant shows the latest chat, unless the student just started a new (still empty) one.
  useEffect(() => {
    if (!activeId && !draftingNew && conversations.length > 0) onSelect(conversations[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationsQuery.data]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sendMessage.isPending, activeId]);

  // Keep the answer in view while it is being written.
  useEffect(() => {
    if (sendMessage.streamText) bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [sendMessage.streamText]);

  // Nothing is saved yet: the chat is created with the first message, so an unused "new chat" leaves no trace.
  const handleNewChat = () => {
    setDraft('');
    setHistoryOpen(false);
    startNewChat();
  };

  const dispatchMessage = async (text: string, file: File | null = null) => {
    const content = text.trim();
    if ((!content && !file) || sendMessage.isPending || createConversation.isPending) return;
    setDraft('');
    let targetId = activeId;
    if (!targetId) {
      const created = await createConversation.mutateAsync({});
      targetId = created.id;
      onSelect(targetId);
    }
    sendMessage.mutate(
      { conversationId: targetId, content, file, currentPage: pageLabel(pathname) },
      // Give the text back when sending fails, so the student does not have to type it again.
      { onError: () => setDraft((current) => current || content) },
    );
  };

  const pending = sendMessage.isPending ? sendMessage.variables : undefined;

  const deleteChat = (id: string) => {
    setDeletingId(id);
    deleteConversation.mutate(id, {
      onSuccess: () => {
        if (id === activeId) {
          // Open the next most recent chat, or an empty new chat when none is left.
          const next = conversations.find((c) => c.id !== id)?.id;
          if (next) onSelect(next);
          else startNewChat();
        }
      },
      onSettled: () => setDeletingId(null),
    });
  };

  const showWelcome =
    !pending && (!activeId || (!messagesQuery.isLoading && !messagesQuery.isError && messages.length === 0));

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <header className="flex h-14 shrink-0 items-center gap-1.5 border-b border-line pl-4 pr-3">
        {/* The FAAPS mark, the same image as the browser tab icon. */}
        <img src="/favicon.png" alt="" aria-hidden="true" className="mr-1.5 size-7 shrink-0 object-contain" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-ink-primary">Advisor Assistant</h2>
          {activeConversation?.title && activeConversation.title !== 'New Advising Chat' && (
            <p className="truncate text-xs text-ink-subtle">{activeConversation.title}</p>
          )}
        </div>
        {!studentContext.isLoading && !studentContext.hasTranscript && (
          <Link
            to="/student/curriculum?drawer=import"
            onClick={onClose}
            className="hidden shrink-0 items-center gap-1.5 rounded-md bg-brand-soft px-2.5 py-1.5 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-soft-strong sm:inline-flex"
          >
            <UploadSimple className="size-3.5" /> Upload transcript
          </Link>
        )}
        <div className="relative">
          <button
            type="button"
            data-chat-history-toggle
            onClick={() => setHistoryOpen((v) => !v)}
            aria-label="Past chats"
            aria-expanded={historyOpen}
            aria-haspopup="menu"
            title="Past chats"
            className={cn(ICON_BUTTON, historyOpen && 'bg-line-soft text-ink-primary')}
          >
            <ClockCounterClockwise className="size-4" />
          </button>
          {historyOpen && (
            <ChatHistoryMenu
              conversations={conversations}
              activeId={activeId}
              isLoading={conversationsQuery.isLoading}
              deletingId={deletingId}
              onSelect={(id) => {
                onSelect(id);
                setHistoryOpen(false);
              }}
              onDelete={deleteChat}
              onClose={() => setHistoryOpen(false)}
            />
          )}
        </div>
        <button type="button" onClick={handleNewChat} aria-label="New chat" title="New chat" className={ICON_BUTTON}>
          <NotePencil className="size-4" />
        </button>
        <button type="button" onClick={onClose} aria-label="Close Advisor Assistant" className={ICON_BUTTON}>
          <X className="size-4" />
        </button>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-surface-page px-4 py-4">
          {messagesQuery.isLoading && activeId && !pending ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className={cn('h-14 animate-pulse rounded-lg bg-white', i % 2 === 0 ? 'ml-auto w-2/3' : 'w-2/3')}
                />
              ))}
            </div>
          ) : messagesQuery.isError && activeId ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <p className="text-sm font-semibold text-ink-primary">Unable to load messages</p>
              <button
                type="button"
                onClick={() => messagesQuery.refetch()}
                className="rounded-md border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover"
              >
                Try again
              </button>
            </div>
          ) : showWelcome ? (
            <ChatWelcomeState
              userName={user?.fullName}
              studentContext={studentContext}
              disabled={sendMessage.isPending || createConversation.isPending}
              onSelectPrompt={(prompt) => void dispatchMessage(prompt)}
            />
          ) : (
            <div className="space-y-4">
              {messages.map((m, i) => {
                // A failed answer can be retried by sending the student's question again.
                const question = m.isFallback && i > 0 && messages[i - 1].sender === 'USER' ? messages[i - 1] : null;
                const canRetry = question && i === messages.length - 1 && !sendMessage.isPending;
                return (
                  <ChatBubble
                    key={m.id}
                    message={m}
                    onRetry={canRetry ? () => void dispatchMessage(question.content) : undefined}
                  />
                );
              })}
              {pending && (
                <>
                  <PendingUserBubble content={pending.content} fileName={pending.file?.name} />
                  {sendMessage.streamText ? <StreamingBubble text={sendMessage.streamText} /> : <TypingBubble />}
                </>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <ChatComposer
          draft={draft}
          onDraftChange={setDraft}
          isBusy={sendMessage.isPending || createConversation.isPending}
          onSend={(text, file) => void dispatchMessage(text, file)}
        />
      </div>
    </div>
  );
}
