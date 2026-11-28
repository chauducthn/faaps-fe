import { useMemo, useState } from 'react';
import { CheckCircle, MagnifyingGlass, Stack, X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { EffectiveCurriculumCourse } from './curriculumBlockRules';
import { classifyStatus } from './curriculumCourseHelpers';
import { PoolCourseCard } from './CurriculumPoolCard';

interface Props {
  allCourses: EffectiveCurriculumCourse[];
  poolCourseCodes: Set<string>;
  transcriptByCode: Map<string, TranscriptRow>;
  currentSem: number;
  draftLabel: string;
  isSaving: boolean;
  draggingCourse?: EffectiveCurriculumCourse | null;
  onSelectInspect: (course: EffectiveCurriculumCourse) => void;
  onAddToDraft: (course: EffectiveCurriculumCourse) => void;
  onDropToPool?: (course: EffectiveCurriculumCourse) => void;
  onDragStartCourse: (course: EffectiveCurriculumCourse) => void;
  onDragEndCourse: () => void;
}

type PoolFilter = 'DEBT' | 'ALL';

export function CurriculumCoursePoolPanel({
  allCourses, poolCourseCodes, transcriptByCode, currentSem, draftLabel, isSaving,
  draggingCourse, onSelectInspect, onAddToDraft, onDropToPool, onDragStartCourse, onDragEndCourse,
}: Props) {
  const [filter, setFilter] = useState<PoolFilter>('ALL');
  const [query, setQuery] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const pooled = useMemo(() => {
    const items = allCourses
      .filter((c) => poolCourseCodes.has(c.code.trim().toUpperCase()))
      .map((course) => {
        const status = classifyStatus(transcriptByCode.get(course.code.trim().toUpperCase()));
        const isFailed = status === 'FAILED';
        const isOverdue =
          status === 'NOT_TAKEN' && course.defaultSemesterNumber > 0 && course.defaultSemesterNumber < currentSem;
        return { course, isFailed, isOverdue };
      });
    return items.sort((a, b) => {
      const rank = (x: typeof a) => (x.isFailed ? 0 : x.isOverdue ? 1 : 2);
      return (
        rank(a) - rank(b) ||
        a.course.defaultSemesterNumber - b.course.defaultSemesterNumber ||
        a.course.code.localeCompare(b.course.code)
      );
    });
  }, [allCourses, poolCourseCodes, transcriptByCode, currentSem]);

  const debtCount = useMemo(() => pooled.filter((x) => x.isFailed || x.isOverdue).length, [pooled]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pooled.filter((x) => {
      if (filter === 'DEBT' && !x.isFailed && !x.isOverdue) return false;
      return !q || x.course.code.toLowerCase().includes(q) || x.course.name.toLowerCase().includes(q);
    });
  }, [pooled, filter, query]);

  const chips: { key: PoolFilter; label: string; count: number }[] = [
    { key: 'ALL', label: 'All Pool', count: pooled.length },
    { key: 'DEBT', label: 'Failed & Due', count: debtCount },
  ];

  const canDrop = !!draggingCourse && !!onDropToPool && !poolCourseCodes.has(draggingCourse.code.trim().toUpperCase());

  return (
    <aside
      onDragOver={(e) => {
        if (!canDrop) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (!isDragOver) setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        if (!canDrop || !draggingCourse) return;
        e.preventDefault();
        setIsDragOver(false);
        onDropToPool?.(draggingCourse);
      }}
      className={cn(
        'flex flex-col overflow-hidden rounded-lg border bg-white shadow-2xs transition-colors lg:h-full',
        isDragOver ? 'border-brand ring-2 ring-brand/20' : 'border-line',
      )}
    >
      <div className="shrink-0 space-y-2.5 border-b border-line-soft p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
              <Stack className="size-[18px]" aria-hidden />
            </span>
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-ink-primary">Course Pool</h3>
              <p className="text-[11px] text-ink-muted">Drag into {draftLabel} or drop here to unschedule</p>
            </div>
          </div>
          <span className="rounded-sm bg-brand-soft px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-brand-ink ring-1 ring-inset ring-brand/20">
            {pooled.length} left
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setFilter(c.key)}
              className={cn(
                'inline-flex h-7 items-center gap-1 rounded-sm px-2.5 text-[11px] font-medium transition-colors',
                filter === c.key
                  ? 'bg-brand text-white'
                  : 'bg-surface-page text-ink-muted ring-1 ring-inset ring-line hover:bg-surface-hover hover:text-ink-primary',
              )}
            >
              <span>{c.label}</span>
              <span className="tabular-nums opacity-80">{c.count}</span>
            </button>
          ))}
        </div>

        <div className="relative">
          <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter pool courses..."
            className="h-8 w-full rounded-md border border-line bg-white pr-7 pl-8 text-xs text-ink-primary placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/50 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear pool filter"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-ink-subtle transition-colors hover:text-ink-secondary"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <CheckCircle className="size-8 text-emerald-500" weight="fill" aria-hidden />
            <p className="mt-2 text-xs font-semibold text-ink-secondary">No courses match this filter</p>
          </div>
        ) : (
          visible.map(({ course, isFailed, isOverdue }) => (
            <PoolCourseCard
              key={`${course.courseId}-${course.code}`}
              course={course}
              isFailed={isFailed}
              isOverdue={isOverdue}
              inDraft={false}
              draftLabel={draftLabel}
              isSaving={isSaving}
              onSelectInspect={onSelectInspect}
              onAddToDraft={onAddToDraft}
              onDragStartCourse={onDragStartCourse}
              onDragEndCourse={onDragEndCourse}
            />
          ))
        )}
      </div>
    </aside>
  );
}
