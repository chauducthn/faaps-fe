import { useEffect, useRef, useState } from 'react';
import { PaperPlaneTilt, ChatCircleDots } from '@phosphor-icons/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { appointmentService } from '../../services/appointmentService';
import { appointmentChatKey, useAppointmentChannel } from '../../hooks/useAppointmentChannel';

export function AppointmentChatPanel({
  appointmentId,
  role,
  readOnly = false,
}: {
  appointmentId: string;
  role: 'student' | 'advisor';
  readOnly?: boolean;
}) {
  const [content, setContent] = useState('');
  const queryClient = useQueryClient();
  const bottom = useRef<HTMLDivElement>(null);
  const aiTyping = useAppointmentChannel(appointmentId);
  const query = useQuery({
    queryKey: appointmentChatKey(appointmentId),
    queryFn: () => appointmentService.getChatMessages(appointmentId, role),
  });
  const send = useMutation({
    mutationFn: () => appointmentService.sendChatMessage(appointmentId, role, content.trim()),
    onSuccess: (message) => {
      queryClient.setQueryData(appointmentChatKey(appointmentId), (current: typeof query.data = []) =>
        current.some((item) => item.id === message.id) ? current : [...current, message]);
      setContent('');
    },
  });
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [query.data?.length]);

  return (
    <section className="flex min-h-64 flex-col overflow-hidden rounded-lg border border-line bg-white">
      <header className="flex items-center gap-2 border-b border-line-soft px-4 py-3">
        <ChatCircleDots className="size-4 text-brand" aria-hidden />
        <h3 className="text-sm font-semibold text-ink-primary">Appointment chat</h3>
      </header>
      <div className="flex min-h-40 flex-1 flex-col gap-2 overflow-y-auto bg-surface-page p-3" aria-live="polite">
        {query.isLoading && <p className="text-xs text-ink-muted">Loading messages…</p>}
        {query.isError && <p role="alert" className="text-xs text-red-600">Could not load the appointment chat.</p>}
        {query.data?.map((message) => (
          <article key={message.id} className={`max-w-[85%] rounded-lg border border-line bg-white p-2.5 ${message.senderRole === role.toUpperCase() ? 'self-end' : 'self-start'}`}>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              {message.senderRole === 'AI' ? 'AI · shared reply' : message.senderName ?? message.senderRole.toLowerCase()}
            </p>
            <p className="whitespace-pre-wrap break-words text-sm text-ink-primary">{message.content}</p>
            <time className="mt-1 block text-right text-[10px] tabular-nums text-ink-subtle">
              {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </time>
          </article>
        ))}
        {aiTyping && <p role="status" className="text-xs text-ink-muted">AI is answering…</p>}
        <div ref={bottom} />
      </div>
      {readOnly ? (
        <p className="border-t border-line-soft px-4 py-3 text-xs text-ink-muted">This appointment chat is read-only.</p>
      ) : (
        <form className="flex gap-2 border-t border-line-soft p-3" onSubmit={(event) => { event.preventDefault(); if (content.trim()) send.mutate(); }}>
          <input
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={4000}
            aria-label="Appointment chat message"
            placeholder="Write a message…"
            className="h-9 min-w-0 flex-1 rounded-md border border-line bg-white px-3 text-sm text-ink-primary placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
          {content.endsWith('@') && <button type="button" onClick={() => setContent((current) => `${current}AI `)}
            className="self-center rounded-md border border-line px-2 py-1 text-xs text-brand">@AI</button>}
          <button type="submit" disabled={!content.trim() || send.isPending} aria-label="Send message"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-brand text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50">
            <PaperPlaneTilt className="size-4" aria-hidden />
          </button>
        </form>
      )}
    </section>
  );
}
