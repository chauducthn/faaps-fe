// Advisor Assistant slide-over: opened from the ✦ button in the student header, on any page, the same way the
// profile drawer is. The open chat is kept in a store, so closing and reopening returns to it.
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAdvisorDrawer } from '../stores/useAdvisorDrawer';
import { ChatPanel } from './ChatPanel';

const PANEL_CLASS =
  // Same width as the profile drawer (ProfileDrawer), so both slide-overs feel like one system.
  'absolute inset-y-0 right-0 flex w-full max-w-[30rem] flex-col border-l border-line bg-white ' +
  'shadow-[-24px_0_64px_-24px_rgb(0_0_0/0.35)] animate-in slide-in-from-right duration-200 ease-out ' +
  'motion-reduce:animate-none';

export function AdvisorAssistantDrawer() {
  const open = useAdvisorDrawer((s) => s.open);
  const setOpen = useAdvisorDrawer((s) => s.setOpen);
  const activeId = useAdvisorDrawer((s) => s.activeId);
  const setActiveId = useAdvisorDrawer((s) => s.setActiveId);

  useEffect(() => {
    if (!open) return;
    // The history dropdown catches Escape first (capture phase), so Escape closes it before the drawer.
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, setOpen]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/30 animate-in fade-in-0 duration-200 motion-reduce:animate-none"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <aside role="dialog" aria-modal="true" aria-label="Advisor Assistant" className={PANEL_CLASS}>
        <ChatPanel activeId={activeId} onSelect={setActiveId} onClose={() => setOpen(false)} />
      </aside>
    </div>,
    document.body,
  );
}
