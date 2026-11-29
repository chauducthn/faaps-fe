// Left column of StudentLearningPlan: every course of the curriculum, grouped by semester, with a search box and
// each course's task progress. Below lg it is replaced by a select (LearningPlanMobilePicker).

import { useEffect, useMemo, useRef, useState } from 'react';
import { MagnifyingGlass, X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { CoursePlan, CurriculumCourse, TranscriptRow } from '../../../academic/services/studentAcademicService';
import { classifyStatus, type CourseStatusKind } from '../curriculum/curriculumCourseHelpers';
import {
  studentEyebrowClass,
  studentPaneClass,
  studentPaneScrollClass,
} from '@/shared/components/learning/studentStyles';
import { StudentSelect } from '../StudentSelect';

interface LearningPlanCourseSidebarProps {
  options: CurriculumCourse[];
  plans: CoursePlan[];
  /** Results by course code, to colour each course and semester like the Curriculum "All" view. */
  transcriptByCode?: Map<string, TranscriptRow>;
  selectedCourseId: string;
  isLoading: boolean;
  isError: boolean;
  onSelect: (courseId: string) => void;
  onRetry: () => void;
}

export function LearningPlanMobilePicker({
  options,
  selectedCourseId,
  disabled,
  onSelect,
}: {
  options: CurriculumCourse[];
  selectedCourseId: string;
  disabled: boolean;
  onSelect: (courseId: string) => void;
}) {
  return (
    <div className="lg:hidden">
      <label htmlFor="learning-plan-course" className={studentEyebrowClass}>
        Course
      </label>
      <StudentSelect
        id="learning-plan-course"
        value={selectedCourseId}
        onChange={(e) => onSelect(e.target.value)}
        disabled={disabled}
      >
        {options.map((c) => (
          <option key={c.courseId} value={c.courseId}>
            {c.code} · {c.name}
          </option>
        ))}
      </StudentSelect>
    </div>
  );
}

/** Course row colours, the same language as the Curriculum course cards. */
const ROW_TONE: Record<CourseStatusKind, { row: string; dot: string; score: string }> = {
  PASSED: { row: 'border-emerald-200/80 bg-emerald-50/50 hover:bg-emerald-50', dot: 'bg-emerald-500', score: 'text-emerald-700' },
  IN_PROGRESS: { row: 'border-brand/25 bg-brand-soft/50 hover:bg-brand-soft', dot: 'bg-brand', score: 'text-brand-ink' },
  FAILED: { row: 'border-red-200/90 bg-red-50/50 hover:bg-red-50', dot: 'bg-red-500', score: 'text-red-700' },
  NOT_TAKEN: { row: 'border-line bg-white hover:bg-surface-hover', dot: 'bg-ink-subtle/50', score: 'text-ink-muted' },
};

/** How a semester stands, as the coloured edge and word of its header (like TermHeaderBar). */
function semesterState(kinds: CourseStatusKind[]) {
  const failed = kinds.filter((k) => k === 'FAILED').length;
  const passed = kinds.filter((k) => k === 'PASSED').length;
  if (failed > 0) return { word: `${failed} to retake`, edge: 'bg-red-500', text: 'text-red-700', passed };
  if (kinds.includes('IN_PROGRESS')) return { word: 'In progress', edge: 'bg-brand', text: 'text-brand-ink', passed };
  if (kinds.length > 0 && passed === kinds.length) return { word: 'Completed', edge: 'bg-emerald-500', text: 'text-emerald-700', passed };
  return { word: 'Upcoming', edge: 'bg-ink-subtle', text: 'text-ink-muted', passed };
}

/** "Sem 3", "Prep 1"; courses outside a curriculum semester go last. */
const semesterLabel = (sem: number) => (sem > 0 ? `Sem ${sem}` : sem < 0 ? `Prep ${-sem}` : 'Other courses');
const semesterOrder = (sem: number) => (sem < 0 ? sem - 100 : sem === 0 ? 1000 : sem);

export function LearningPlanCourseSidebar({
  options,
  plans,
  transcriptByCode,
  selectedCourseId,
  isLoading,
  isError,
  onSelect,
  onRetry,
}: LearningPlanCourseSidebarProps) {
  const rowOf = (c: CurriculumCourse) => transcriptByCode?.get(c.code.trim().toUpperCase());
  const [query, setQuery] = useState('');

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const bySem = new Map<number, CurriculumCourse[]>();
    for (const c of options) {
      if (q && !c.code.toLowerCase().includes(q) && !c.name.toLowerCase().includes(q)) continue;
      const list = bySem.get(c.semesterNumber) ?? [];
      list.push(c);
      bySem.set(c.semesterNumber, list);
    }
    return [...bySem.entries()]
      .sort(([a], [b]) => semesterOrder(a) - semesterOrder(b))
      .map(([sem, courses]) => ({ sem, courses: courses.sort((a, b) => a.code.localeCompare(b.code)) }));
  }, [options, query]);

  const planByCourse = useMemo(() => new Map(plans.map((p) => [p.header.courseId, p])), [plans]);

  // Bring the selected course into view: when the page opens on a course (?course=EXE101) or another part of the
  // page selects one, the list slides to it. A course already fully visible (clicked in the list) stays put.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = scrollRef.current;
    if (!box || !selectedCourseId || isLoading) return;
    const item = [...box.querySelectorAll<HTMLElement>('[data-course-id]')].find(
      (el) => el.dataset.courseId === selectedCourseId,
    );
    if (!item) return;
    const boxRect = box.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    // The semester header sticks to the top of the list, so it hides the first ~44px.
    const stickyHeader = 44;
    const visible = itemRect.top >= boxRect.top + stickyHeader && itemRect.bottom <= boxRect.bottom;
    if (visible) return;
    const target = box.scrollTop + (itemRect.top - boxRect.top) - (box.clientHeight - itemRect.height) / 2;
    const top = Math.max(0, target);
    if (typeof box.scrollTo === 'function') box.scrollTo({ top, behavior: 'smooth' });
    else box.scrollTop = top;
  }, [selectedCourseId, isLoading, groups]);
  const planned = options.filter((c) => planByCourse.has(c.courseId)).length;

  return (
    <section aria-label="Your courses" className={cn(studentPaneClass, 'hidden lg:flex')}>
      <div className="shrink-0 space-y-2.5 border-b border-line-soft px-4 py-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Your courses</h2>
          <span className="text-[12px] tabular-nums text-ink-muted">
            {options.length > 0 ? `${planned}/${options.length} planned` : 'None yet'}
          </span>
        </div>
        <div className="relative">
          <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses..."
            aria-label="Search courses"
            className="h-8 w-full rounded-md border border-line bg-white pr-7 pl-8 text-xs text-ink-primary placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/50 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-ink-subtle transition-colors hover:text-ink-secondary"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          )}
        </div>
      </div>

      <div ref={scrollRef} className={cn(studentPaneScrollClass, 'bg-surface-page')}>
        {isLoading ? (
          <ul className="space-y-2 p-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="h-12 animate-pulse rounded-md bg-line-soft" />
            ))}
          </ul>
        ) : isError ? (
          <div className="p-4 text-center">
            <p className="text-[13px] font-semibold text-ink-primary">Unable to load courses</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 inline-flex h-8 items-center rounded-md border border-line bg-white px-3 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-surface-hover"
            >
              Try again
            </button>
          </div>
        ) : options.length === 0 ? (
          <p className="p-4 text-[13px] text-ink-muted">
            No courses yet. Once your curriculum is assigned, your courses will appear here.
          </p>
        ) : groups.length === 0 ? (
          <p className="p-4 text-center text-[13px] text-ink-muted">No course matches “{query.trim()}”.</p>
        ) : (
          groups.map((g) => {
            const kinds = g.courses.map((c) => classifyStatus(rowOf(c)));
            const state = semesterState(kinds);
            const pct = kinds.length ? Math.round((state.passed / kinds.length) * 100) : 0;
            return (
              <div key={g.sem} role="group" aria-label={semesterLabel(g.sem)}>
                {/* Semester bar: coloured edge and word say how the term stands, like the Curriculum "All" view. */}
                <div className="sticky top-0 z-10 bg-surface-page px-2 pt-2 pb-1">
                  <div className="relative flex items-center justify-between gap-2 overflow-hidden rounded-md bg-white py-1.5 pr-2.5 pl-3.5 shadow-2xs ring-1 ring-inset ring-line">
                    <span className={cn('absolute inset-y-0 left-0 w-1', state.edge)} aria-hidden />
                    <span className="flex min-w-0 items-baseline gap-2">
                      <span className="text-[12px] font-semibold tracking-tight text-ink-primary">{semesterLabel(g.sem)}</span>
                      <span className={cn('truncate text-[11px] font-medium', state.text)}>{state.word}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <span className="h-1 w-10 overflow-hidden rounded-full bg-line-soft" aria-hidden>
                        <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="font-mono text-[10px] tabular-nums text-ink-muted">
                        {state.passed}/{kinds.length}
                      </span>
                    </span>
                  </div>
                </div>
                <ul className="space-y-1 px-2 pt-1 pb-2">
                  {g.courses.map((course, i) => {
                    const plan = planByCourse.get(course.courseId);
                    const done = plan?.tasks.filter((t) => t.completed).length ?? 0;
                    const total = plan?.tasks.length ?? 0;
                    const selected = course.courseId === selectedCourseId;
                    const kind = kinds[i];
                    const tone = ROW_TONE[kind];
                    const record = rowOf(course);
                    const result =
                      record?.finalScore != null && (kind === 'PASSED' || kind === 'FAILED')
                        ? record.finalScore.toFixed(1)
                        : kind === 'IN_PROGRESS'
                          ? 'Studying'
                          : kind === 'PASSED'
                            ? 'Passed'
                            : null;
                    return (
                      <li key={course.courseId}>
                        <button
                          type="button"
                          onClick={() => onSelect(course.courseId)}
                          data-course-id={course.courseId}
                          aria-current={selected ? 'true' : undefined}
                          className={cn(
                            'grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 rounded-md border px-2.5 py-2 text-left transition-colors',
                            tone.row,
                            selected && 'border-brand ring-2 ring-brand/25',
                          )}
                        >
                          <span className={cn('size-2 shrink-0 rounded-full', tone.dot)} aria-hidden />
                          <span className="min-w-0">
                            <span className={cn('block font-mono text-[12px] font-semibold', selected ? 'text-brand-ink' : 'text-ink-primary')}>
                              {course.code}
                            </span>
                            <span className="block truncate text-[12px] text-ink-muted" title={course.name}>
                              {course.name}
                            </span>
                          </span>
                          <span className="flex flex-col items-end gap-1">
                            {result && (
                              <span className={cn('text-[11px] font-semibold tabular-nums', tone.score)}>{result}</span>
                            )}
                            {plan ? (
                              <span className="flex items-center gap-1" title={`${done} of ${total} tasks done`}>
                                <span className="h-1 w-8 overflow-hidden rounded-full bg-line-soft" aria-hidden>
                                  <span
                                    className="block h-full rounded-full bg-brand"
                                    style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }}
                                  />
                                </span>
                                <span className="text-[10px] font-semibold tabular-nums text-ink-secondary">
                                  {done}/{total}
                                </span>
                              </span>
                            ) : (
                              !result && <span className="text-[11px] text-ink-subtle">No plan</span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
