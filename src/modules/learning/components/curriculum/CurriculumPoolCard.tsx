import { DotsSixVertical, Plus, WarningCircle } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { isCourseDraggable, type EffectiveCurriculumCourse } from './curriculumBlockRules';
import { formatTermShort } from './curriculumPrereqRules';
import { studentTagClass } from '@/shared/components/learning/studentStyles';

interface PoolCourseCardProps {
  course: EffectiveCurriculumCourse;
  isFailed: boolean;
  isOverdue: boolean;
  inDraft: boolean;
  draftLabel: string;
  isSaving: boolean;
  onSelectInspect: (course: EffectiveCurriculumCourse) => void;
  onAddToDraft: (course: EffectiveCurriculumCourse) => void;
  onDragStartCourse: (course: EffectiveCurriculumCourse) => void;
  onDragEndCourse: () => void;
}

export function PoolCourseCard({
  course, isFailed, isOverdue, inDraft, draftLabel, isSaving,
  onSelectInspect, onAddToDraft, onDragStartCourse, onDragEndCourse,
}: PoolCourseCardProps) {
  const draggable = isCourseDraggable(course);
  return (
    <div
      role="button"
      tabIndex={0}
      draggable={draggable}
      onClick={() => onSelectInspect(course)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectInspect(course);
        }
      }}
      onDragStart={(e) => {
        if (!draggable) return;
        e.dataTransfer.setData('text/plain', course.code);
        e.dataTransfer.effectAllowed = 'move';
        onDragStartCourse(course);
      }}
      onDragEnd={onDragEndCourse}
      className={cn(
        'group min-w-0 rounded-lg border p-3 text-left transition-colors',
        draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
        isFailed
          ? 'border-red-200 bg-red-50/60 hover:border-red-300 hover:bg-red-50'
          : 'border-amber-200 bg-amber-50/50 hover:border-amber-300 hover:bg-amber-50/85',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {draggable && (
            <DotsSixVertical
              className={cn(
                'size-3.5 shrink-0 transition-colors',
                isFailed ? 'text-red-300 group-hover:text-red-500' : 'text-amber-400/70 group-hover:text-amber-600',
              )}
              aria-hidden
            />
          )}
          <span className={cn('font-mono text-xs font-semibold', isFailed ? 'text-red-900' : 'text-amber-950')}>
            {course.code}
          </span>
          <span
            className={cn(
              studentTagClass,
              'font-mono text-[10px]',
              isFailed
                ? 'bg-red-100/80 text-red-700'
                : 'bg-amber-100/80 text-amber-800',
            )}
          >
            {formatTermShort(course.defaultSemesterNumber)}
          </span>
          <span
            className={cn(
              studentTagClass,
              'bg-white/80 font-mono text-[10px] text-ink-secondary ring-1 ring-inset ring-line',
            )}
          >
            {course.credits} {course.credits === 1 ? 'credit' : 'credits'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {isFailed ? (
            <span
              className={cn(
                studentTagClass,
                'bg-red-100 text-red-700',
              )}
            >
              <WarningCircle className="size-3" weight="fill" aria-hidden /> Failed
            </span>
          ) : (
            <span className={cn(studentTagClass, 'bg-amber-100 text-amber-800')}>
              {isOverdue ? 'Overdue' : 'Not taken'}
            </span>
          )}
          {inDraft ? (
            <span className={cn(studentTagClass, 'bg-brand-soft text-brand-ink ring-1 ring-inset ring-brand/20')}>
              In Draft
            </span>
          ) : draggable ? (
            <button
              type="button"
              disabled={isSaving}
              title={`Add ${course.code} to ${draftLabel}`}
              onClick={(e) => {
                e.stopPropagation();
                onAddToDraft(course);
              }}
              className="inline-flex h-6 items-center gap-0.5 rounded-md border border-brand/25 bg-brand-soft/60 px-1.5 text-[10px] font-semibold text-brand-ink transition-colors hover:bg-brand-soft disabled:opacity-50"
            >
              <Plus className="size-3" weight="bold" aria-hidden /> Draft
            </button>
          ) : null}
        </div>
      </div>
      <p className="mt-1.5 line-clamp-2 text-xs font-medium text-ink-secondary">{course.name}</p>
    </div>
  );
}
