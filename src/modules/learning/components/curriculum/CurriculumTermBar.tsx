import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowCounterClockwise } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { EffectiveCurriculumCourse, EligibilityResult, RegularBlockMeta } from './curriculumBlockRules';
import type { TermTab } from './curriculumCourseHelpers';
import { PlanResetMenu } from './PlanResetMenu';

/** A short time label for a term (FA2026 -> FA26) and an optional tag (Draft, OJT, Plan). */
export type TermTimeLabel = { short: string; note?: string };

/** How many terms the windowed strip shows at once: the one before, the current one, the one after. */
const WINDOW = 3;
/** Slots on the moving track: the three shown plus one hidden on each side, which slide in during a move. */
const TRACK = WINDOW + 2;
/** One slide step; the wheel waits for it so every notch finishes before the next starts. */
const SLIDE_MS = 220;
/** A pause between trackpad events this long starts a new swipe. */
const GESTURE_GAP_MS = 90;
/** Trackpad distance (px) a swipe needs before it moves a term. */
const SWIPE_DISTANCE = 20;
/** A wheel event at least this big is one notch of a mouse wheel; smaller ones come from a trackpad. */
const NOTCH_DELTA = 50;

interface Props {
  termTabs: TermTab[];
  termToSemCode?: Map<number, string>;
  activeTabId?: string;
  isSearching: boolean;
  draggingCourse: EffectiveCurriculumCourse | null;
  dragOverSem: number | null;
  regularBlocks: RegularBlockMeta[];
  /** Failed courses per tab id: a red dot on the term. */
  failedByTabId?: Map<string, number>;
  /** Id of the "All terms" tab; shown first when given. */
  allTabId?: string;
  /**
   * Show three terms at a time (previous · current · next) with arrows to slide, labelled by time.
   * Without it the strip is one scrolling row of every term.
   */
  windowed?: { nowTabId?: string; labels: Map<string, TermTimeLabel> };
  /** Optional Reset button (pages without their own planning toolbar). */
  placementCount?: number;
  isSaving?: boolean;
  onResetAll?: () => void;
  /** With these, the ↺ icon opens a menu: Load Sem N, Clear Draft and Reset all changes. */
  draftCount?: number;
  draftPlacementCount?: number;
  currentSem?: number;
  onLoadDefaultDraft?: () => void;
  onClearDraft?: () => void;
  topLeftSlot?: ReactNode;
  topRightSlot?: ReactNode;
  validatePlacement: (course: EffectiveCurriculumCourse, targetSem: number, block: RegularBlockMeta) => EligibilityResult;
  onSelectTab: (tabId: string) => void;
  onSetDragOverSem: (sem: number | null) => void;
  onDropToTerm: (targetSem: number) => void;
}

const HIDDEN_SCROLLBAR = 'overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';


export function CurriculumTermBar({
  termTabs,
  termToSemCode,
  activeTabId,
  isSearching,
  draggingCourse,
  dragOverSem,
  regularBlocks,
  failedByTabId,
  allTabId,
  windowed,
  placementCount = 0,
  isSaving = false,
  onResetAll,
  draftCount = 0,
  draftPlacementCount = 0,
  currentSem = 1,
  onLoadDefaultDraft,
  onClearDraft,
  topLeftSlot,
  topRightSlot,
  validatePlacement,
  onSelectTab,
  onSetDragOverSem,
  onDropToTerm,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);
  // The selected term is always the middle slot (when "All" is selected, the current term is). The slots either
  // side show its neighbours, looping round: before the first term comes the last one, after the last the first.
  const activeIndex = termTabs.findIndex((t) => t.id === activeTabId);
  const nowIndex = termTabs.findIndex((t) => t.id === windowed?.nowTabId);
  const center = activeIndex >= 0 ? activeIndex : Math.max(0, nowIndex);
  const count = termTabs.length;
  /** Index wrapped into the list, so moving past either end loops round. */
  const wrap = (index: number) => ((index % count) + count) % count;
  const selectAt = (index: number) => {
    if (count === 0) return;
    const t = termTabs[wrap(index)];
    if (t && t.id !== activeTabId) onSelectTab(t.id);
  };
  const latest = useRef({ center, selectAt });
  latest.current = { center, selectAt };

  // Scrolling over the strip selects the previous / next term, like a picker wheel. The listener is not passive so
  // the page does not scroll along.
  //  - Mouse wheel: one term per notch, never faster than a slide.
  //  - Trackpad: one term per swipe. After a move the strip ignores the swipe's momentum (events that only get
  //    weaker), and opens again as soon as a new swipe shows: the push gets stronger again, the direction flips,
  //    or the events pause briefly. A light swipe is enough, and momentum never moves a second term.
  const windowRef = useRef<HTMLDivElement>(null);
  const wheel = useRef({ acc: 0, lockedUntil: 0, lastAt: 0, inGesture: false, weakest: 0, dir: 0 });
  useEffect(() => {
    const el = windowRef.current;
    if (!el || !windowed) return;
    const onWheel = (e: WheelEvent) => {
      // Firefox reports mouse wheels in lines; bring every event to pixels.
      const scale = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1;
      const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const delta = raw * scale;
      if (delta === 0) return;
      e.preventDefault();
      const w = wheel.current;
      const now = Date.now();
      const sinceLast = now - w.lastAt;
      w.lastAt = now;
      const step = delta > 0 ? 1 : -1;

      if (Math.abs(delta) >= NOTCH_DELTA) {
        if (now < w.lockedUntil) return;
        w.lockedUntil = now + SLIDE_MS;
        w.acc = 0;
        latest.current.selectAt(latest.current.center + step);
        return;
      }

      const strength = Math.abs(delta);
      if (sinceLast > GESTURE_GAP_MS) {
        // A pause: the next events belong to a new swipe.
        w.inGesture = false;
        w.acc = 0;
      } else if (w.inGesture) {
        // Momentum only fades. A push stronger than the weakest one since the move, or a flip in direction,
        // is the finger swiping again.
        const flipped = step !== w.dir && strength >= 2;
        const pushedAgain = strength >= 3 && strength > w.weakest * 1.6;
        w.weakest = Math.min(w.weakest, strength);
        if (!flipped && !pushedAgain) return;
        w.inGesture = false;
        w.acc = 0;
      }
      if (w.acc !== 0 && Math.sign(w.acc) !== step) w.acc = 0;
      w.acc += delta;
      if (Math.abs(w.acc) < SWIPE_DISTANCE) return;
      w.inGesture = true;
      w.weakest = strength;
      w.dir = step;
      w.acc = 0;
      latest.current.selectAt(latest.current.center + step);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [windowed]);

  // Slide instead of swapping labels: after a one-step move the track starts one slot off (where the terms
  // were) and eases back to the centre, so the terms glide across. Longer jumps simply snap.
  const trackRef = useRef<HTMLDivElement>(null);
  const prevCenter = useRef(center);
  useLayoutEffect(() => {
    const el = trackRef.current;
    const prev = prevCenter.current;
    prevCenter.current = center;
    if (!el || !windowed || prev === center || count < WINDOW) return;
    let d = (((center - prev) % count) + count) % count;
    if (d > count / 2) d -= count;
    if (Math.abs(d) !== 1) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const first = el.children[0] as HTMLElement | undefined;
    const second = el.children[1] as HTMLElement | undefined;
    const step = first && second ? second.offsetLeft - first.offsetLeft : 0;
    if (!step) return;
    el.style.transition = 'none';
    el.style.transform = `translateX(${d * step}px)`;
    void el.offsetWidth; // commit the start position before animating
    el.style.transition = `transform ${SLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    el.style.transform = 'translateX(0)';
  }, [center, windowed, count]);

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

  const renderTab = (t: TermTab, compact: boolean, time?: TermTimeLabel, isNow = false, bare = false) => {
    const isActive = t.id === activeTabId && !isSearching;
    const tabCanAccept = draggingCourse
      ? regularBlocks.some((b) => validatePlacement(draggingCourse, t.sem, b).eligible)
      : false;
    const failed = failedByTabId?.get(t.id);
    return (
      <button
        key={t.id}
        type="button"
        role="tab"
        aria-selected={isActive}
        title={
          [t.label, isNow ? 'current term' : null, t.courses.length ? `${t.passed}/${t.courses.length} passed` : null]
            .filter(Boolean)
            .join(' · ') || (termToSemCode?.get(t.sem) ? `${t.label} · ${termToSemCode.get(t.sem)}` : t.label)
        }
        onClick={(e) => {
          onSelectTab(t.id);
          // The windowed strip moves itself; only the flat strip needs to scroll the tab into view.
          if (!windowed) e.currentTarget.scrollIntoView?.({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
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
          // Windowed slots share one width, so the middle term sits at the same place whatever its label.
          bare && 'w-[5rem] px-2 font-mono',
          isNow && !isActive && 'ring-1 ring-inset ring-brand/40',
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
        <span className={cn(bare && 'truncate')}>{time ? time.short : t.label}</span>
        {time?.note && (
          <span className={cn('font-sans text-[10px] font-medium', isActive ? 'text-white/80' : 'text-ink-subtle')}>
            {time.note}
          </span>
        )}
        {/* Past terms keep only their dot; counts matter where there is still something to plan. */}
        {!bare && !compact && t.sem !== 99 && t.courses.length > 0 && (
          <span
            className={cn('font-mono text-[10px] tabular-nums', isActive ? 'text-white/80' : 'text-ink-subtle')}
            title={`${t.passed} of ${t.courses.length} courses passed`}
          >
            {t.passed}/{t.courses.length}
          </span>
        )}
        {bare ? null : failed ? (
          <span
            className={cn('size-1.5 rounded-full', isActive ? 'bg-white' : 'bg-red-500')}
            title={`${failed} failed ${failed === 1 ? 'course' : 'courses'}`}
          />
        ) : (
          t.allPassed && (
            <span
              className={cn('size-1.5 rounded-full', isActive ? 'bg-white' : 'bg-emerald-500')}
              title="All courses passed"
            />
          )
        )}
      </button>
    );
  };

  const allButton = allTabId && (
    <button
      type="button"
      role="tab"
      aria-selected={activeTabId === allTabId && !isSearching}
      title="Every term in one list"
      onClick={() => onSelectTab(allTabId)}
      className={cn(
        'inline-flex h-8 shrink-0 items-center justify-center rounded-md px-2.5 text-xs font-medium transition-colors',
        activeTabId === allTabId && !isSearching
          ? 'bg-brand text-white shadow-2xs'
          : 'text-ink-muted hover:bg-surface-hover hover:text-ink-primary',
      )}
    >
      All
    </button>
  );


  return (
    // The semester strip is the primary control of this workspace, so it keeps a
    // usable minimum width. When the row runs out of space the section tabs wrap
    // onto a second line instead of squeezing the semester strip into a few pixels
    // that leaves none of the tabs visible or clickable.
    <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2">
      {topLeftSlot && <div className="shrink-0">{topLeftSlot}</div>}

      {windowed ? (
        <div className="flex shrink-0 items-center gap-1 rounded-lg border border-line bg-surface-page p-0.5">
          {allButton}
          <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden />
          {/* Previous · current · next, by time. Scroll over it or click a neighbour to move along.
              The visible frame is three slots wide; the track holds five and slides under it. */}
          <div
            ref={windowRef}
            className="w-[calc(3*5rem+4px)] overflow-hidden"
            role="tablist"
            aria-label="Semesters"
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
              e.preventDefault();
              selectAt(center + (e.key === 'ArrowRight' ? 1 : -1));
            }}
          >
            <div ref={trackRef} className="flex w-max -translate-x-[calc(5rem+2px)] items-center gap-0.5 will-change-transform">
              {Array.from({ length: TRACK }, (_, slot) => {
                // With three or more terms the neighbours loop round; with fewer there is nothing to repeat.
                const index = center - 2 + slot;
                const t = count >= WINDOW ? termTabs[wrap(index)] : termTabs[index];
                const offscreen = slot === 0 || slot === TRACK - 1;
                if (!t) return <span key={`blank-${slot}`} aria-hidden className="h-8 w-[5rem] shrink-0" />;
                const tab = renderTab(t, true, windowed.labels.get(t.id), t.id === windowed.nowTabId, true);
                // Slot keys, not term keys: with few terms the same term can sit in two slots of the loop.
                return offscreen ? (
                  <span key={`edge-${slot}`} aria-hidden inert className="flex shrink-0">
                    {tab}
                  </span>
                ) : (
                  <span key={`slot-${slot}`} className="flex shrink-0">
                    {tab}
                  </span>
                );
              })}
            </div>
          </div>
          {/* Reset sits with the strip it resets, as an icon. Always there; disabled with nothing to undo. */}
          {onResetAll && onClearDraft && onLoadDefaultDraft ? (
            <>
              <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden />
              <PlanResetMenu
                placementCount={placementCount}
                draftCount={draftCount}
                draftPlacementCount={draftPlacementCount}
                currentSem={currentSem}
                isSaving={isSaving}
                onLoadDefaultDraft={onLoadDefaultDraft}
                onClearDraft={onClearDraft}
                onResetAll={onResetAll}
              />
            </>
          ) : onResetAll && (
            <>
              <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden />
              <button
                type="button"
                disabled={isSaving || placementCount === 0}
                onClick={onResetAll}
                aria-label={
                  placementCount > 0
                    ? `Reset plan (${placementCount} ${placementCount === 1 ? 'change' : 'changes'})`
                    : 'Reset plan (nothing to reset)'
                }
                title={
                  placementCount > 0
                    ? `Restore default curriculum blocks & semesters (${placementCount} ${placementCount === 1 ? 'change' : 'changes'})`
                    : 'Nothing to reset'
                }
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
              >
                <ArrowCounterClockwise className="size-4" aria-hidden />
              </button>
            </>
          )}
        </div>
      ) : (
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
              'flex w-full items-center gap-0.5',
              HIDDEN_SCROLLBAR,
              isOverflowing ? 'justify-start' : 'justify-between',
            )}
          >
            {allButton}
            {termTabs.map((t) => renderTab(t, false))}
          </div>
        </div>
      )}

      <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
        {!windowed && onResetAll && placementCount > 0 && (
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
