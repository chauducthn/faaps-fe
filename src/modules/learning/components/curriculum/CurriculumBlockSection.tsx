import type { ReactNode } from 'react';
import { BookOpen, Plus } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { BlockSection, PlannedCourseRow } from './curriculumBlockPlanner';
import type { EffectiveCurriculumCourse, EligibilityResult, RegularBlockMeta } from './curriculumBlockRules';
import { classifyStatus } from './curriculumCourseHelpers';

interface Props {
  sec: BlockSection;
  visible: PlannedCourseRow[];
  statusFilter: string;
  isExpandedEmpty: boolean;
  isOver: boolean;
  allowDrag?: boolean;
  draggingCourse: EffectiveCurriculumCourse | null;
  eligibility: EligibilityResult | null;
  transcriptByCode: Map<string, TranscriptRow>;
  renderCard: (item: PlannedCourseRow) => ReactNode;
  onToggleEmpty: (id: string) => void;
  onSetDragOver: (id: string | null) => void;
  onDropToBlock: (course: EffectiveCurriculumCourse, block: RegularBlockMeta) => void;
  /** A term still being planned: show slots and credits instead of a "passed" count that is always 0. */
  planning?: boolean;
  /** No box around the block: a title line over its cards. A dashed frame still marks a drop target. */
  flat?: boolean;
}

export function CurriculumBlockSection({
  sec,
  visible,
  statusFilter,
  isExpandedEmpty,
  isOver,
  allowDrag = true,
  draggingCourse,
  eligibility,
  transcriptByCode,
  renderCard,
  onToggleEmpty,
  onSetDragOver,
  onDropToBlock,
  planning = false,
  flat = false,
}: Props) {
  const canDrop = !!eligibility?.eligible;

  const handleDragOver = (e: React.DragEvent) => {
    if (!draggingCourse || !sec.droppable || !sec.blockMeta) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = canDrop ? 'move' : 'none';
    if (!isOver) onSetDragOver(sec.id);
  };
  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    if (isOver) onSetDragOver(null);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    onSetDragOver(null);
    if (draggingCourse && sec.blockMeta) onDropToBlock(draggingCourse, sec.blockMeta);
  };

  const isDraggingSameBlock = draggingCourse
    ? sec.rows.some((r) => r.course.code.trim().toUpperCase() === draggingCourse.code.trim().toUpperCase())
    : false;
  const showExpandedForDrag = isOver && canDrop;

  if (visible.length === 0) {
    if (!allowDrag || statusFilter !== 'ALL' || !sec.emptyHint) return null;
    if (!isExpandedEmpty && !showExpandedForDrag) {
      return (
        <button
          type="button"
          onClick={() => onToggleEmpty(sec.id)}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'flex w-full items-center justify-between gap-2 rounded-lg border border-dashed px-4 py-2.5 text-left text-xs font-medium transition-colors',
            canDrop
              ? 'border-brand/40 bg-brand-soft/50 py-3.5 text-brand-ink'
              : draggingCourse && eligibility && !eligibility.eligible
                ? 'border-line bg-surface-page text-ink-subtle opacity-60'
                : 'border-line bg-surface-page text-ink-muted hover:border-brand/40 hover:bg-brand-soft/40 hover:text-brand-ink',
            // Flat view: an empty block is one quiet line until a course can be dropped on it.
            flat && !canDrop && 'rounded-md border-transparent bg-transparent px-1 py-1.5 hover:border-transparent hover:bg-surface-hover',
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <Plus className="size-3.5" aria-hidden />
            {canDrop ? `Drag here to expand · ${sec.title}` : `Show ${sec.title}`}
          </span>
          <span className="text-[11px] font-medium text-ink-subtle">
            {draggingCourse && eligibility && !eligibility.eligible ? eligibility.reason : sec.subtitle}
          </span>
        </button>
      );
    }
  }

  const passed = visible.filter(
    (r) => classifyStatus(transcriptByCode.get(r.course.code.trim().toUpperCase())) === 'PASSED',
  ).length;
  const pct = visible.length > 0 ? Math.round((passed / visible.length) * 100) : 0;
  // Planning view of a regular block: how full it is, in slots and credits.
  const showCapacity = planning && sec.droppable && sec.maxSlots > 0;
  const used = sec.rows.length;
  const credits = sec.rows.reduce((sum, r) => sum + r.course.credits, 0);
  const full = used >= sec.maxSlots;

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'rounded-lg border transition-colors',
        isOver && canDrop
          ? 'border-brand bg-brand-soft/50 p-5 ring-2 ring-brand/30'
          : canDrop
            ? 'border-dashed border-brand/30 bg-brand-soft/20 p-4'
            : flat
              ? // A rule above each block but the first, instead of a box.
                'rounded-none border-0 border-t border-line-soft pt-4 first:border-t-0 first:pt-0'
              : 'border-line bg-surface-page p-4',
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {/* Flat view: blocks are sub-sections of a term, so their title stays quiet. */}
          {!flat && <BookOpen className="size-4 text-brand" aria-hidden />}
          <span
            className={cn(
              flat
                ? 'text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary'
                : 'text-xs font-semibold tracking-tight text-ink-primary',
            )}
          >
            {sec.title}
          </span>
          <span className="text-[11px] font-medium text-ink-muted">
            · {showCapacity ? `${used}/${sec.maxSlots} slots · ${credits} cr` : sec.subtitle}
          </span>
          {showCapacity && full && (
            <span className="rounded-sm bg-surface-page px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted ring-1 ring-inset ring-line">
              Full
            </span>
          )}
        </div>
        {draggingCourse && eligibility && !eligibility.eligible ? (
          <span className="text-[11px] font-medium text-amber-700">{eligibility.reason}</span>
        ) : showCapacity && visible.length > 0 ? null : visible.length > 0 ? (
          <div className="flex items-center gap-2">
            <div className={cn('overflow-hidden rounded-full bg-line-soft', flat ? 'h-1 w-12' : 'h-1.5 w-16')}>
              <div className="h-full rounded-full bg-emerald-500 transition-[width]" style={{ width: `${pct}%` }} />
            </div>
            <span
              className={cn(
                'font-mono text-[11px] tabular-nums',
                flat ? 'font-medium text-ink-subtle' : 'font-semibold text-ink-secondary',
              )}
            >
              {passed}/{visible.length} passed
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onToggleEmpty(sec.id)}
            className="text-[11px] font-semibold text-ink-subtle transition-colors hover:text-ink-secondary"
          >
            Hide
          </button>
        )}
      </div>

      {visible.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visible.map(renderCard)}
          {isOver && canDrop && !isDraggingSameBlock && draggingCourse && (
            <div className="flex min-h-[108px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-brand bg-brand-soft px-4 text-center">
              <span className="font-mono text-xs font-semibold text-brand-ink">Drop {draggingCourse.code} here</span>
              <span className="mt-0.5 text-[11px] font-medium text-brand-ink/80">{sec.title}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {isOver && canDrop && draggingCourse ? (
            <div className="flex h-24 flex-col items-center justify-center rounded-lg border-2 border-dashed border-brand bg-brand-soft px-4 text-center sm:col-span-2">
              <span className="font-mono text-xs font-semibold text-brand-ink">
                Drop {draggingCourse.code} into {sec.blockMeta?.shortName}
              </span>
              <span className="mt-0.5 text-[11px] font-medium text-brand-ink/80">{sec.emptyHint}</span>
            </div>
          ) : (
            Array.from({ length: Math.min(2, sec.maxSlots) }).map((_, i) => (
              <div
                key={i}
                className="flex h-20 items-center justify-center rounded-lg border border-dashed border-line bg-white/60 px-4 text-center text-xs text-ink-subtle"
              >
                Slot {i + 1} · {sec.emptyHint}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
