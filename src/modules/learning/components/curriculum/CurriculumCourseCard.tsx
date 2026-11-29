import type { ReactNode } from 'react';
import { CheckCircle, Clock, DotsSixVertical, WarningCircle, X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { PlannedCourseRow } from './curriculumBlockPlanner';
import { isCourseDraggable, type EffectiveCurriculumCourse } from './curriculumBlockRules';
import { classifyStatus, type AttemptSummary, type CourseStatusKind } from './curriculumCourseHelpers';
import { studentTagClass } from '@/shared/components/learning/studentStyles';

const CARD_SURFACE: Record<CourseStatusKind, string> = {
  PASSED: 'bg-emerald-50/50 border-emerald-200/80 hover:border-emerald-300 hover:bg-emerald-50',
  IN_PROGRESS: 'bg-brand-soft/40 border-brand/20 hover:border-brand/35 hover:bg-brand-soft/60',
  FAILED: 'bg-red-50/50 border-red-200/90 hover:border-red-300 hover:bg-red-50',
  NOT_TAKEN: 'bg-white border-line hover:border-ink-subtle/50 hover:bg-surface-hover',
};

const CARD_SELECTED_BG: Record<CourseStatusKind, string> = {
  PASSED: 'bg-emerald-50/60',
  IN_PROGRESS: 'bg-brand-soft/70',
  FAILED: 'bg-red-50/70',
  NOT_TAKEN: 'bg-surface-page',
};

const STATUS_TONE: Record<CourseStatusKind, 'success' | 'brand' | 'danger' | 'neutral'> = {
  PASSED: 'success',
  IN_PROGRESS: 'brand',
  FAILED: 'danger',
  NOT_TAKEN: 'neutral',
};

/**
 * Card actions (drag handle, Move to, remove) stay out of the way until the card is hovered or focused, on
 * devices with a precise pointer only: touch screens always show them. An open menu keeps them visible.
 */
const REVEAL_ON_HOVER =
  'transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 ' +
  'pointer-fine:group-focus-within:opacity-100 pointer-fine:has-[[aria-expanded=true]]:opacity-100';

/** Workload as a quiet dot + word in the meta line: it informs the plan, it is not the card's headline. */
const WORKLOAD_DOT: Record<string, { label: string; dot: string }> = {
  LIGHT: { label: 'Light', dot: 'bg-emerald-500' },
  MEDIUM: { label: 'Medium', dot: 'bg-amber-500' },
  HEAVY: { label: 'Heavy', dot: 'bg-red-500' },
};

function StatusBadge({ row, failCount = 0, planning = false }: { row?: TranscriptRow; failCount?: number; planning?: boolean }) {
  const kind = classifyStatus(row);
  // On a term still being planned every course is "not taken"; saying so on each card is noise.
  if (planning && kind === 'NOT_TAKEN') return null;
  const score = row?.finalScore != null ? ` · ${row.finalScore.toFixed(1)}` : '';
  const label =
    kind === 'PASSED'
      ? `Passed${score}`
      : kind === 'IN_PROGRESS'
        ? 'Studying'
        : kind === 'FAILED'
          ? `Failed${failCount > 1 ? ` ×${failCount}` : ''}${score}`
          : 'Not taken';
  const icon =
    kind === 'PASSED' ? (
      <CheckCircle className="size-3.5" weight="fill" aria-hidden />
    ) : kind === 'IN_PROGRESS' ? (
      <Clock className="size-3.5" weight="fill" aria-hidden />
    ) : kind === 'FAILED' ? (
      <WarningCircle className="size-3.5" weight="fill" aria-hidden />
    ) : undefined;
  return (
    <StatusPill tone={STATUS_TONE[kind]} icon={icon}>
      {label}
    </StatusPill>
  );
}

interface Props {
  item: PlannedCourseRow;
  row?: TranscriptRow;
  history?: AttemptSummary;
  isSelected: boolean;
  isDragging: boolean;
  showSemester: boolean;
  allowDrag?: boolean;
  onSelect: (course: EffectiveCurriculumCourse) => void;
  onDragStart: (course: EffectiveCurriculumCourse) => void;
  onDragEnd: () => void;
  onRemoveFromDraft?: (course: EffectiveCurriculumCourse) => void;
  /** Extra lines under the card (Study Journey puts its review or study advice here). */
  note?: ReactNode;
  /** "Move to…" control, shown beside the status on cards the student can plan. */
  moveMenu?: ReactNode;
  /** The card sits on a term still being planned (Draft, plan terms): hide "Not taken". */
  planning?: boolean;
  /** The Draft's own semester: "From Sem N" is only worth showing for courses from another semester. */
  draftBaseSem?: number;
}

function shortGroupTag(groupName: string): string {
  const g = groupName.trim();
  if (/^English Prep$/i.test(g)) return 'PEN';
  if (/^Physical Education$/i.test(g)) return 'PE';
  if (/^Musical Instrument$/i.test(g)) return 'TMI';
  return g.split(/\s*[—–]\s*/)[0].trim();
}

export function CurriculumCourseCard({
  item,
  row,
  history,
  isSelected,
  isDragging,
  showSemester,
  allowDrag = true,
  onSelect,
  onDragStart,
  onDragEnd,
  onRemoveFromDraft,
  note,
  moveMenu,
  planning = false,
  draftBaseSem,
}: Props) {
  const { course } = item;
  const draggable = allowDrag && isCourseDraggable(course) && classifyStatus(row) !== 'PASSED';
  const placement = course.placement;
  const movedSem = placement && placement.semesterNumber !== course.defaultSemesterNumber;

  const groupTag = course.groupName ? shortGroupTag(course.groupName) : null;
  // The backend tells us when a curriculum course was met through a declared
  // substitute. That is authoritative, so it wins over the code-based guess.
  const satisfiedVia = course.satisfiedViaCode?.trim().toUpperCase() ?? null;
  const equivalentFrom =
    satisfiedVia ??
    (row && row.courseCode.trim().toUpperCase() !== course.code.trim().toUpperCase() ? row.courseCode : null);
  const formatTerm = (s: number) => (s < 0 ? `Prep ${-s}` : s === 0 ? 'Prep' : `Sem ${s}`);
  const placementTag = placement
    ? placement.planMode === 'DRAFT'
      ? draftBaseSem != null && course.defaultSemesterNumber === draftBaseSem
        ? null
        : `From ${formatTerm(course.defaultSemesterNumber)}`
      : placement.planMode === 'RETAKE'
        ? 'Retake'
        : movedSem
          ? `${formatTerm(course.defaultSemesterNumber)}→${formatTerm(placement.semesterNumber)}`
          : 'Custom'
    : course.takenSemesterCode
      ? course.takenSemesterCode
      : null;
  const failCount = history?.failCount ?? 0;
  const passCount = history?.passCount ?? 0;
  const isFailedNow = classifyStatus(row) === 'FAILED';
  // While failed, the count lives in the status ("Failed ×2 · 0.0"); after a later pass it stays as history.
  const showFailHistory = failCount > 0 && !isFailedNow;
  const hasMetaTags = !!(equivalentFrom || placementTag || groupTag || showFailHistory || passCount > 1);
  // Meta tags share line 2 with the course name; each one shrinks with an
  // ellipsis instead of wrapping, so every card keeps the same fixed height.
  const workload = course.workload ? WORKLOAD_DOT[course.workload.level] : null;
  /** One muted meta item; the separator dot comes from the list. */
  const meta = 'min-w-0 shrink truncate';

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={draggable}
      onClick={() => onSelect(course)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(course);
        }
      }}
      onDragStart={(e) => {
        if (!draggable) return;
        e.dataTransfer.setData('text/plain', course.code);
        e.dataTransfer.effectAllowed = 'move';
        onDragStart(course);
      }}
      onDragEnd={onDragEnd}
      className={cn(
        // Fixed height, three lines: identity + status / the full course name / quiet meta.
        'group relative flex min-w-0 flex-col gap-1.5 overflow-hidden rounded-lg border px-4 py-3 text-left transition-colors',
        note ? 'justify-start' : 'h-[100px] justify-center',
        draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
        isDragging && 'scale-[0.98] opacity-50',
        isSelected
          ? cn(CARD_SELECTED_BG[classifyStatus(row)], 'border-brand ring-2 ring-brand/20')
          : CARD_SURFACE[classifyStatus(row)],
      )}
    >
      {/* Drag handle overlays the left edge, so it never pushes the code out of line with the name. */}
      {draggable && (
        <DotsSixVertical
          className={cn(
            'absolute top-1/2 left-0.5 size-3.5 -translate-y-1/2 text-ink-subtle group-hover:text-ink-muted',
            !isSelected && REVEAL_ON_HOVER,
          )}
          aria-hidden
        />
      )}

      {/* Line 1: identity on the left, the result and the card actions on the right. */}
      <div className="flex h-6 min-w-0 items-center gap-2">
        <div className="flex min-w-0 flex-1 items-baseline gap-1.5 overflow-hidden">
          {showSemester && (
            <span className={cn(studentTagClass, 'shrink-0 self-center whitespace-nowrap bg-surface-page font-mono text-[10px] text-ink-muted ring-1 ring-inset ring-line')}>
              Sem {course.semesterNumber}
            </span>
          )}
          <span className="shrink-0 font-mono text-sm font-semibold tracking-tight text-ink-primary transition-colors group-hover:text-brand-ink">
            {course.code}
          </span>
          <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-subtle">
            {course.credits} {course.credits === 1 ? 'credit' : 'credits'}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <StatusBadge row={row} failCount={failCount} planning={planning} />
          {moveMenu && <span className={cn('inline-flex', !isSelected && REVEAL_ON_HOVER)}>{moveMenu}</span>}
          {onRemoveFromDraft && (
            <button
              type="button"
              title="Remove from Draft Term"
              aria-label={`Remove ${course.code} from Draft Term`}
              onClick={(e) => {
                e.stopPropagation();
                onRemoveFromDraft(course);
              }}
              className={cn(
                'inline-flex size-5 items-center justify-center rounded-md text-ink-subtle hover:bg-red-50 hover:text-red-600',
                !isSelected && REVEAL_ON_HOVER,
              )}
            >
              <X className="size-3.5" aria-hidden />
            </button>
          )}
        </div>
      </div>

      {/* Line 2: the course name on its own line, so it rarely needs cutting. */}
      <p title={course.name} className="h-5 min-w-0 truncate text-[13px] font-medium leading-5 text-ink-secondary">
        {course.name}
      </p>

      {/* Line 3: quiet meta text (workload, group, placement, history) instead of pills. */}
      <div className="flex h-4 min-w-0 items-center">
        {(workload || hasMetaTags) && (
          <ul className="flex min-w-0 items-center gap-x-1.5 overflow-hidden text-[11px] leading-4 text-ink-muted [&>li+li]:before:mr-1.5 [&>li+li]:before:text-ink-subtle [&>li+li]:before:content-['·']">
            {workload && course.workload && (
              <li className={cn(meta, 'inline-flex shrink-0 items-center gap-1')} title={`Workload: ${workload.label} (${course.workload.score}/100)`}>
                <span className={cn('size-1.5 shrink-0 rounded-full', workload.dot)} aria-hidden />
                {workload.label}
              </li>
            )}
            {groupTag && (
              <li className={cn(meta, 'font-mono')} title={course.groupName ?? undefined}>
                {groupTag}
              </li>
            )}
            {placementTag && (
              <li className={cn(meta, 'font-medium text-brand-ink')} title={placementTag}>
                {placementTag}
              </li>
            )}
            {equivalentFrom && (
              <li className={cn(meta, 'font-mono')} title={`Completed via equivalent course ${equivalentFrom}`}>
                via {equivalentFrom}
              </li>
            )}
            {showFailHistory && (
              <li className={cn(meta, 'font-medium text-red-700')} title={`Failed ${failCount} time(s)`}>
                Failed ×{failCount}
              </li>
            )}
            {passCount > 1 && (
              <li className={cn(meta, 'font-medium text-emerald-700')} title={`Passed ${passCount} times`}>
                Passed ×{passCount}
              </li>
            )}
          </ul>
        )}
      </div>
      {note}
    </div>
  );
}
