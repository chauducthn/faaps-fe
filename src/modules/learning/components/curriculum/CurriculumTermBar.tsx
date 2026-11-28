import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowCounterClockwise } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { EffectiveCurriculumCourse, EligibilityResult, RegularBlockMeta } from './curriculumBlockRules';
import type { TermTab } from './curriculumCourseHelpers';

interface Props {
  termTabs: TermTab[];
  termToSemCode?: Map<number, string>;
  activeTabId?: string;
  isSearching: boolean;
  draggingCourse: EffectiveCurriculumCourse | null;
  dragOverSem: number | null;
  regularBlocks: RegularBlockMeta[];
  placementCount: number;
  isSaving: boolean;
  topLeftSlot?: ReactNode;
  topRightSlot?: ReactNode;
  validatePlacement: (course: EffectiveCurriculumCourse, targetSem: number, block: RegularBlockMeta) => EligibilityResult;
  onSelectTab: (tabId: string) => void;
  onSetDragOverSem: (sem: number | null) => void;
  onDropToTerm: (targetSem: number) => void;
  onResetAll: () => void;
}

export function CurriculumTermBar({
  termTabs,
  termToSemCode,
  activeTabId,
  isSearching,
  draggingCourse,
  dragOverSem,
  regularBlocks,
  placementCount,
  isSaving,
  topLeftSlot,
  topRightSlot,
  validatePlacement,
  onSelectTab,
  onSetDragOverSem,
  onDropToTerm,
  onResetAll,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  const syncOverflow = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setIsOverflowing(el.scrollWidth > el.clientWidth + 2);
  }, []);

  useEffect(() => {
    syncOverflow();
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(syncOverflow);
    ro.observe(el);
    return () => ro.disconnect();
  }, [syncOverflow, termTabs]);

  return (
    // The semester strip is the primary control of this workspace, so it keeps a
    // usable minimum width. When the row runs out of space the section tabs wrap
    // onto a second line instead of squeezing the semester strip into a few pixels
    // that leaves none of the tabs visible or clickable.
    <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2">
      {topLeftSlot && <div className="shrink-0">{topLeftSlot}</div>}

      <div className="flex min-w-[260px] flex-1 basis-[260px] items-center rounded-lg border border-line bg-surface-page p-0.5">
        <div
          ref={scrollRef}
          role="tablist"
          aria-label="Semesters"
          onWheel={(e) => {
            if (e.currentTarget.scrollWidth <= e.currentTarget.clientWidth) return;
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              e.currentTarget.scrollLeft += e.deltaY;
            }
          }}
          className={cn(
            'flex w-full items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
            isOverflowing ? 'justify-start' : 'justify-between',
          )}
        >
          {termTabs.map((t) => {
            const isActive = t.id === activeTabId && !isSearching;
            const tabCanAccept = draggingCourse
              ? regularBlocks.some((b) => validatePlacement(draggingCourse, t.sem, b).eligible)
              : false;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                title={termToSemCode?.get(t.sem) ? `${t.label} · ${termToSemCode.get(t.sem)}` : t.label}
                onClick={(e) => {
                  onSelectTab(t.id);
                  e.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
                }}
                onDragOver={(e) => {
                  if (!draggingCourse || t.sem === 0) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = tabCanAccept ? 'move' : 'none';
                  if (dragOverSem !== t.sem) onSetDragOverSem(t.sem);
                }}
                onDragLeave={() => {
                  if (dragOverSem === t.sem) onSetDragOverSem(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  onDropToTerm(t.sem);
                }}
                className={cn(
                  'inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors',
                  dragOverSem === t.sem && tabCanAccept
                    ? 'bg-brand text-white'
                    : draggingCourse && !tabCanAccept && !isActive
                      ? 'text-ink-subtle opacity-45'
                      : isActive
                        ? 'bg-brand text-white shadow-2xs'
                        : t.sem === 99
                          ? 'border border-dashed border-brand/30 bg-brand-soft text-brand-ink hover:bg-brand-soft/70'
                          : 'text-ink-muted hover:bg-surface-hover hover:text-ink-primary',
                )}
              >
                <span>{t.label}</span>
                {t.allPassed && (
                  <span
                    className={cn('size-1.5 rounded-full', isActive ? 'bg-white' : 'bg-emerald-500')}
                    title="All courses passed"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
        {placementCount > 0 && (
          <button
            type="button"
            disabled={isSaving}
            onClick={onResetAll}
            title="Restore default curriculum blocks & semesters"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-semibold text-ink-secondary shadow-2xs transition-colors hover:border-brand/40 hover:text-brand-ink disabled:opacity-50"
          >
            <ArrowCounterClockwise className="size-4" aria-hidden /> Reset ({placementCount})
          </button>
        )}
        {topRightSlot}
      </div>
    </div>
  );
}
