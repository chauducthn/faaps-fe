import type { ReactNode } from 'react';
import { CheckCircle, Clock, DotsSixVertical, WarningCircle, X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import { WorkloadBadge } from '../../../academic/components/WorkloadBadge';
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

function StatusBadge({ row }: { row?: TranscriptRow }) {
  const kind = classifyStatus(row);
  const score = row?.finalScore != null ? ` · ${row.finalScore.toFixed(1)}` : '';
  const label =
    kind === 'PASSED'
      ? `Passed${score}`
      : kind === 'IN_PROGRESS'
        ? 'Studying'
        : kind === 'FAILED'
          ? `Failed${score}`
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
      ? `From ${formatTerm(course.defaultSemesterNumber)}`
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
  const hasMetaTags = !!(equivalentFrom || placementTag || groupTag || failCount > 0 || passCount > 1);
  // Meta tags share line 2 with the course name; each one shrinks with an
  // ellipsis instead of wrapping, so every card keeps the same fixed height.
  const metaTag = 'block min-w-0 shrink truncate leading-4';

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
        // Fixed height: line 1 = identity + status, line 2 = name + meta tags.
        'group flex min-w-0 flex-col gap-2 overflow-hidden rounded-lg border px-3.5 py-3 text-left transition-colors',
        note ? 'justify-start' : 'h-[76px] justify-center',
        draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
        isDragging && 'scale-[0.98] opacity-50',
        isSelected
          ? cn(CARD_SELECTED_BG[classifyStatus(row)], 'border-brand ring-2 ring-brand/20')
          : CARD_SURFACE[classifyStatus(row)],
      )}
    >
      <div className="flex h-6 min-w-0 items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
          {draggable && (
            <DotsSixVertical className="size-3.5 shrink-0 text-ink-subtle transition-colors group-hover:text-ink-muted" aria-hidden />
          )}
          {showSemester && (
            <span className={cn(studentTagClass, 'shrink-0 whitespace-nowrap bg-surface-page font-mono text-[10px] text-ink-muted ring-1 ring-inset ring-line')}>
              Sem {course.semesterNumber}
            </span>
          )}
          <span className="shrink-0 font-mono text-sm font-semibold tracking-tight text-ink-primary transition-colors group-hover:text-brand-ink">
            {course.code}
          </span>
          <span className={cn(studentTagClass, 'shrink-0 whitespace-nowrap bg-surface-page font-mono text-[11px] text-ink-muted ring-1 ring-inset ring-line')}>
            {course.credits} {course.credits === 1 ? 'credit' : 'credits'}
          </span>
          {course.workload && (
            <WorkloadBadge workload={course.workload} className="shrink-0 px-2 py-0.5 text-[10px]" />
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <StatusBadge row={row} />
          {onRemoveFromDraft && (
            <button
              type="button"
              title="Remove from Draft Term"
              aria-label={`Remove ${course.code} from Draft Term`}
              onClick={(e) => {
                e.stopPropagation();
                onRemoveFromDraft(course);
              }}
              className="inline-flex size-5 items-center justify-center rounded-md text-ink-subtle transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          )}
        </div>
      </div>

      <div className="flex h-5 min-w-0 items-center gap-2">
        <p title={course.name} className="min-w-0 flex-1 truncate text-[13px] font-medium leading-snug text-ink-secondary">
          {course.name}
        </p>
        {hasMetaTags && (
          <div className="flex min-w-0 max-w-[60%] items-center justify-end gap-1">
            {placementTag && (
              <span title={placementTag} className={cn(studentTagClass, metaTag, 'bg-brand-soft text-brand-ink ring-1 ring-inset ring-brand/20')}>
                {placementTag}
              </span>
            )}
            {equivalentFrom && (
              <span
                title={`Completed via equivalent course ${equivalentFrom}`}
                className={cn(studentTagClass, metaTag, 'bg-surface-page font-mono text-[10px] text-ink-secondary ring-1 ring-inset ring-line')}
              >
                via {equivalentFrom}
              </span>
            )}
            {groupTag && (
              <span
                title={course.groupName ?? undefined}
                className={cn(studentTagClass, metaTag, 'bg-surface-page font-mono text-[10px] text-ink-secondary ring-1 ring-inset ring-line')}
              >
                {groupTag}
              </span>
            )}
            {failCount > 0 && (
              <span title={`Failed ${failCount} time(s)`} className={cn(studentTagClass, metaTag, 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200/80')}>
                Failed ×{failCount}
              </span>
            )}
            {passCount > 1 && (
              <span title={`Passed ${passCount} times`} className={cn(studentTagClass, metaTag, 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80')}>
                Passed ×{passCount}
              </span>
            )}
          </div>
        )}
      </div>
      {note}
    </div>
  );
}
