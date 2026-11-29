// "Move to…" on a course card: the click/keyboard alternative to dragging a course to another term.
// The menu lists the terms the course could go to; a term the placement rules refuse is shown disabled with the
// reason, the same check drag-and-drop uses. Rendered in a portal because the card clips its overflow.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowsLeftRight, Stack } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { MENU_PANEL_CLASS } from '@/shared/components/ui/MenuParts';

export interface MoveTarget {
  sem: number;
  label: string;
  eligible: boolean;
  reason?: string;
  current?: boolean;
}

interface Props {
  courseCode: string;
  /** Built when the menu opens, so the rules run against the plan as it is now. */
  getTargets: () => MoveTarget[];
  onMove: (sem: number) => void;
  onMoveToPool?: () => void;
}

const stop = (event: { stopPropagation: () => void }) => event.stopPropagation();

export function CourseMoveMenu({ courseCode, getTargets, onMove, onMoveToPool }: Props) {
  const [open, setOpen] = useState(false);
  const [targets, setTargets] = useState<MoveTarget[]>([]);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    const r = buttonRef.current.getBoundingClientRect();
    const width = 240;
    setPos({ top: r.bottom + 6, left: Math.max(8, Math.min(window.innerWidth - width - 8, r.right - width)) });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !buttonRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
    };
    const close = () => setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Move ${courseCode} to another term`}
        title="Move to…"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          if (!open) setTargets(getTargets());
          setOpen((v) => !v);
        }}
        onKeyDown={stop}
        onMouseDown={stop}
        draggable={false}
        className={cn(
          'inline-flex size-5 items-center justify-center rounded-md text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink-primary',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
          open && 'bg-surface-hover text-ink-primary',
        )}
      >
        <ArrowsLeftRight className="size-3.5" aria-hidden />
      </button>
      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={`Move ${courseCode}`}
            onClick={stop}
            onKeyDown={stop}
            style={{ top: pos.top, left: pos.left }}
            className={cn(MENU_PANEL_CLASS, 'fixed right-auto z-[60] mt-0 w-60 max-h-80 overflow-y-auto')}
          >
            <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Move {courseCode} to
            </p>
            {targets.map((t) => (
              <button
                key={t.sem}
                type="button"
                role="menuitem"
                disabled={!t.eligible || t.current}
                title={!t.eligible ? t.reason : undefined}
                onClick={() => {
                  setOpen(false);
                  onMove(t.sem);
                }}
                className={cn(
                  'flex w-full flex-col items-start rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                  t.eligible && !t.current
                    ? 'font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
                    : 'cursor-not-allowed text-ink-subtle',
                )}
              >
                <span className="flex w-full items-center justify-between gap-2">
                  {t.label}
                  {t.current && <span className="text-[11px] font-normal">Current</span>}
                </span>
                {!t.eligible && !t.current && t.reason && (
                  <span className="line-clamp-2 text-[11px] font-normal leading-snug">{t.reason}</span>
                )}
              </button>
            ))}
            {onMoveToPool && (
              <>
                <div className="my-1 border-t border-line-soft" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onMoveToPool();
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary"
                >
                  <Stack className="size-4 text-ink-subtle" aria-hidden />
                  Course pool
                </button>
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
