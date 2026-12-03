// Renders one editable semester section as a 2-column course card grid matching RoadmapJourneyBoard.

import { WarningCircle } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { RoadmapCourse } from '../../../ai/types/ai-student';
import { studentSelectClass, studentTagClass } from '@/shared/components/learning/studentStyles';
import { computeTermTargetGpa, parseScoreInput, termLabel } from './customRoadmapPreview';

export const SOFT_CREDIT_LIMIT = 21;

interface Props {
  term: string;
  courses: RoadmapCourse[];
  termOptions: string[];
  termOrder: Map<string, number>;
  termOfCode: Map<string, string>;
  scoreById: Record<string, string>;
  onMoveCourse: (courseId: string, nextTermCode: string) => void;
  onScoreChange: (courseId: string, value: string) => void;
}

export function CustomRoadmapTermSection({
  term,
  courses,
  termOptions,
  termOrder,
  termOfCode,
  scoreById,
  onMoveCourse,
  onScoreChange,
}: Props) {
  const credits = courses.reduce((sum, c) => sum + c.credits, 0);
  const over = credits > SOFT_CREDIT_LIMIT;
  const termGpa = computeTermTargetGpa(courses, scoreById);
  const myIndex = termOrder.get(term) ?? 0;

  return (
    <section aria-label={`${term} courses`}>
      <div className="sticky top-0 z-10 -mx-4 mb-3 bg-surface-page px-4 pt-3 pb-1">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
          <div className="flex items-baseline gap-2">
            <h3 className="text-sm font-semibold tracking-tight text-ink-primary">
              <span className="font-mono">{term}</span>
              <span className="ml-1.5 font-normal text-ink-muted">{termLabel(term)}</span>
            </h3>
            <span className="text-xs tabular-nums text-ink-muted">
              {courses.length} {courses.length === 1 ? 'course' : 'courses'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {termGpa != null && (
              <span
                className={cn(
                  studentTagClass,
                  'bg-white font-mono tabular-nums text-brand-ink ring-1 ring-inset ring-brand/20',
                )}
                title="Credit-weighted target GPA for this term"
              >
                GPA {termGpa.toFixed(2)}
              </span>
            )}
            <span
              className={cn(
                studentTagClass,
                'font-mono tabular-nums ring-1 ring-inset',
                over ? 'bg-amber-50 text-amber-700 ring-amber-600/20' : 'bg-white text-ink-muted ring-line',
              )}
            >
              {credits} cr
            </span>
          </div>
        </header>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {courses.map((course) => {
          const early = (course.prerequisites ?? []).filter((p) => {
            const at = termOfCode.get(p.toUpperCase());
            return at !== undefined && (termOrder.get(at) ?? 0) >= myIndex;
          });
          const scoreState = parseScoreInput(scoreById[course.courseId]);
          return (
            <article
              key={course.courseId}
              className="flex flex-col justify-between gap-3 rounded-lg border border-line bg-white p-3.5 shadow-2xs transition-colors hover:border-line-strong"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold text-ink-primary">{course.courseCode}</span>
                    <span className={cn(studentTagClass, 'font-mono tabular-nums')}>{course.credits} cr</span>
                    {course.retake && (
                      <span className={cn(studentTagClass, 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/15')}>
                        Retake
                      </span>
                    )}
                  </div>
                  {course.categoryName && (
                    <span className="truncate text-[11px] text-ink-subtle">{course.categoryName}</span>
                  )}
                </div>

                <p className="line-clamp-2 text-[13px] font-medium leading-snug text-ink-primary" title={course.courseName}>
                  {course.courseName}
                </p>

                {early.length > 0 && (
                  <p className="flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-600/15">
                    <WarningCircle className="size-3.5 shrink-0" weight="fill" aria-hidden />
                    <span>Needs {early.join(', ')} finished in an earlier term</span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-line-soft pt-2.5">
                <div className="flex items-center gap-1.5">
                  <label className="text-[11px] font-medium text-ink-muted" htmlFor={`score-${course.courseId}`}>
                    Target GPA
                  </label>
                  <input
                    id={`score-${course.courseId}`}
                    aria-label={`Target GPA for ${course.courseCode}`}
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    value={scoreById[course.courseId] ?? ''}
                    onChange={(e) => onScoreChange(course.courseId, e.target.value)}
                    placeholder="—"
                    title="Target score for this course (0 – 10)"
                    className={cn(
                      'h-8 w-16 rounded-md border bg-white px-2 text-right font-mono text-xs tabular-nums focus:outline-none focus:ring-2',
                      scoreState.invalid
                        ? 'border-red-400 text-red-700 focus:border-red-500 focus:ring-red-200'
                        : 'border-line text-ink-primary focus:border-brand focus:ring-brand/15',
                    )}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="sr-only" htmlFor={`move-${course.courseId}`}>
                    Move {course.courseCode} to term
                  </label>
                  <select
                    id={`move-${course.courseId}`}
                    value={term}
                    onChange={(e) => onMoveCourse(course.courseId, e.target.value)}
                    className={cn(studentSelectClass(), 'h-8 w-24 shrink-0 py-0 font-mono text-xs')}
                  >
                    {termOptions.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
