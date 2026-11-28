// Past chats as a small dropdown under the history icon: just the chat name and a delete button.
import { useEffect, useRef } from 'react';
import { SpinnerGap, Trash } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';

export interface ChatHistoryItem {
  id: string;
  title?: string | null;
}

export function ChatHistoryMenu({
  conversations,
  activeId,
  isLoading,
  deletingId,
  onSelect,
  onDelete,
  onClose,
}: {
  conversations: ChatHistoryItem[];
  activeId: string | null;
  isLoading: boolean;
  deletingId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      // Clicks on the history icon itself are handled by its own toggle.
      const target = event.target as HTMLElement;
      if (ref.current?.contains(target) || target.closest('[data-chat-history-toggle]')) return;
      onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Past chats"
      // Five rows (2rem each) plus the padding; longer histories scroll.
      className="absolute right-0 top-full z-20 mt-1 max-h-[10.5rem] w-72 overflow-y-auto overscroll-contain rounded-md border border-line bg-white p-1 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.3)] animate-in fade-in-0 zoom-in-95 duration-100 motion-reduce:animate-none"
    >
      {isLoading ? (
        <p className="px-2.5 py-3 text-xs text-ink-muted">Loading…</p>
      ) : conversations.length === 0 ? (
        <p className="px-2.5 py-3 text-xs text-ink-muted">No chats yet.</p>
      ) : (
        conversations.map((c) => {
          const title = c.title || 'New Advising Chat';
          const deleting = deletingId === c.id;
          return (
            <div
              key={c.id}
              className={cn(
                'group flex h-8 shrink-0 items-center rounded-sm',
                c.id === activeId ? 'bg-brand-soft' : 'hover:bg-surface-hover',
                deleting && 'opacity-50',
              )}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => onSelect(c.id)}
                className={cn(
                  'h-full min-w-0 flex-1 truncate px-2.5 text-left text-[13px]',
                  c.id === activeId ? 'font-medium text-brand-ink' : 'text-ink-secondary',
                )}
                title={title}
              >
                {title}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => onDelete(c.id)}
                aria-label={`Delete chat ${title}`}
                title="Delete chat"
                className="mr-1 shrink-0 rounded-sm p-1 text-ink-subtle transition-colors hover:text-red-600"
              >
                {deleting ? <SpinnerGap className="size-3.5 animate-spin" /> : <Trash className="size-3.5" />}
              </button>
            </div>
          );
        })
      )}
    </div>
  );
}
