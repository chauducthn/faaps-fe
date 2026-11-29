// The ↺ icon beside the term strip: one place to put the plan back. Load Sem N refills the Draft with the
// semester's default courses; Clear Draft empties it; Reset all changes puts every course back in its default
// term and block. While a change is saving the icon spins.
import { useEffect, useRef, useState } from 'react';
import { ArrowCounterClockwise, ArrowsClockwise, Eraser, SpinnerGap } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { MENU_PANEL_CLASS } from '@/shared/components/ui/MenuParts';

interface Props {
  placementCount: number;
  draftCount: number;
  /** Changes made to the Draft itself: Load Sem N undoes them. */
  draftPlacementCount: number;
  currentSem: number;
  isSaving: boolean;
  onLoadDefaultDraft: () => void;
  onClearDraft: () => void;
  onResetAll: () => void;
}

const ITEM =
  'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] font-medium text-ink-secondary ' +
  'transition-colors hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none ' +
  'focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:text-ink-subtle ' +
  'disabled:hover:bg-transparent [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-ink-subtle';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function PlanResetMenu({
  placementCount,
  draftCount,
  draftPlacementCount,
  currentSem,
  isSaving,
  onLoadDefaultDraft,
  onClearDraft,
  onResetAll,
}: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const nothing = placementCount === 0 && draftCount === 0 && draftPlacementCount === 0;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={isSaving || nothing}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={isSaving ? 'Saving your plan' : nothing ? 'Reset plan (nothing to reset)' : 'Reset plan'}
        title={nothing ? 'Nothing to reset' : 'Clear Draft or reset your plan'}
        className={cn(
          'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors',
          'hover:bg-surface-hover hover:text-ink-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
          open && 'bg-surface-hover text-ink-primary',
        )}
      >
        {isSaving ? (
          <SpinnerGap className="size-4 animate-spin" aria-hidden />
        ) : (
          <ArrowCounterClockwise className="size-4" aria-hidden />
        )}
      </button>
      {open && (
        <div role="menu" aria-label="Reset plan" className={cn(MENU_PANEL_CLASS, 'min-w-[15rem]')}>
          <button
            type="button"
            role="menuitem"
            disabled={draftPlacementCount === 0}
            onClick={() => {
              setOpen(false);
              onLoadDefaultDraft();
            }}
            className={ITEM}
          >
            <ArrowsClockwise aria-hidden />
            <span className="flex flex-col">
              Load Sem {currentSem}
              <span className="text-[11px] font-normal text-ink-subtle">
                {draftPlacementCount > 0 ? `Refill the Draft with Sem ${currentSem}'s courses` : 'The Draft already has them'}
              </span>
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={draftCount === 0}
            onClick={() => {
              setOpen(false);
              onClearDraft();
            }}
            className={cn(ITEM, 'hover:text-red-600 [&:hover_svg]:text-red-600')}
          >
            <Eraser aria-hidden />
            <span className="flex flex-col">
              Clear Draft
              <span className="text-[11px] font-normal text-ink-subtle">
                {draftCount > 0 ? `Empty the next term (${plural(draftCount, 'course', 'courses')})` : 'The draft is already empty'}
              </span>
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={placementCount === 0}
            onClick={() => {
              setOpen(false);
              onResetAll();
            }}
            className={ITEM}
          >
            <ArrowCounterClockwise aria-hidden />
            <span className="flex flex-col">
              Reset all changes
              <span className="text-[11px] font-normal text-ink-subtle">
                {placementCount > 0
                  ? `Default terms and blocks (${plural(placementCount, 'change', 'changes')})`
                  : 'No changes to undo'}
              </span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
