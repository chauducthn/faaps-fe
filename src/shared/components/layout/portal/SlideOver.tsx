// Right-hand slide-over shared by the profile drawer and other side panels (transcript import, setup).
// Same header as the Advisor Assistant: FAAPS mark, title over a subtitle, close button.
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';

const PANEL_CLASS =
  'absolute inset-y-0 right-0 flex w-full max-w-[30rem] flex-col border-l border-line bg-surface-page ' +
  'shadow-[-24px_0_64px_-24px_rgb(0_0_0/0.35)] animate-in slide-in-from-right duration-200 ease-out ' +
  'motion-reduce:animate-none';

const CLOSE_CLASS =
  'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-ink-subtle transition-colors ' +
  'hover:bg-line-soft hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40';

interface SlideOverProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** Accessible name of the dialog; defaults to the title. */
  ariaLabel?: string;
  closeLabel?: string;
  /** Extra classes for the panel, e.g. a different max width. */
  panelClassName?: string;
  children: ReactNode;
}

export function SlideOver({
  open,
  onClose,
  title,
  subtitle,
  ariaLabel,
  closeLabel,
  panelClassName,
  children,
}: SlideOverProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/30 animate-in fade-in-0 duration-200 motion-reduce:animate-none"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside role="dialog" aria-modal="true" aria-label={ariaLabel ?? title} className={cn(PANEL_CLASS, panelClassName)}>
        <header className="flex h-14 shrink-0 items-center gap-1.5 border-b border-line bg-white pl-4 pr-3">
          <img src="/favicon.png" alt="" aria-hidden="true" className="mr-1.5 size-7 shrink-0 object-contain" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-ink-primary">{title}</h2>
            {subtitle && <p className="truncate text-xs text-ink-subtle">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={closeLabel ?? `Close ${title}`} className={CLOSE_CLASS}>
            <X className="size-4" aria-hidden />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
      </aside>
    </div>,
    document.body,
  );
}
