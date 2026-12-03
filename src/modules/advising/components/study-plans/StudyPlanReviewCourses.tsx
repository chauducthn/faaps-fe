// Compact semester-grouped 2-column course grid with prerequisite checks for StudyPlanReviewModal.

import { useState } from 'react';
import { Check, X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { studentTagClass } from '@/shared/components/learning/studentStyles';
import type { LookupCourse } from '../../types/academic-lookup';
import type { AdvisorStudyPlanDetail } from '../../types/study-plan';
import { groupPlanCoursesBySemester, type PlanCourseItem } from './groupPlanCourses';

interface StudyPlanReviewCoursesProps {
  detail: AdvisorStudyPlanDetail;
  courseByCode: Map<string, LookupCourse>;
  passedByCode: Map<string, number | null>;
}

function CourseCard({
  course,
  courseByCode,
  passedByCode,
}: {
  course: PlanCourseItem;
  courseByCode: Map<string, LookupCourse>;
  passedByCode: Map<string, number | null>;
}) {
  const lookup = courseByCode.get(course.code);
  const category = lookup?.category ?? null;
  const allPrereqs = (lookup?.prerequisites ?? []).map((p) => ({
    code: p.courseCode,
    name: p.courseName,
  }));
  const missing = allPrereqs.filter((p) => !passedByCode.has(p.code));
  const ok = missing.length === 0;

  return (
    <article
      className={cn(
        'flex flex-col justify-between gap-2 rounded-lg border bg-white p-3 shadow-2xs',
        ok ? 'border-line' : 'border-red-200 ring-1 ring-inset ring-red-500/10',
      )}
    >
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="font-mono text-xs font-semibold text-ink-primary">{course.code}</span>
            <span className={cn(studentTagClass, 'font-mono tabular-nums')}>{course.credits} cr</span>
            {category && <span className="truncate text-[11px] text-ink-subtle">{category}</span>}
          </div>

          {!lookup ? (
            <span className="shrink-0 text-[11px] text-ink-subtle">Unlisted</span>
          ) : ok ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-sm bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/15">
              <Check className="size-3" aria-hidden /> {allPrereqs.length === 0 ? 'Open' : 'Prereqs met'}
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-sm bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-700 ring-1 ring-inset ring-red-600/15">
              <X className="size-3" aria-hidden /> Missing {missing.map((m) => m.code).join(', ')}
            </span>
          )}
        </div>

        <p className="line-clamp-2 text-[13px] font-medium leading-snug text-ink-primary" title={course.name}>
          {course.name}
        </p>
      </div>

      {allPrereqs.length > 0 && (
        <div className="flex flex-wrap gap-1 border-t border-line-soft pt-2">
          {allPrereqs.map((p) => {
            const passed = passedByCode.has(p.code);
            const score = passedByCode.get(p.code);
            return (
              <span
                key={p.code}
                title={p.name}
                className={cn(
                  'inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-medium ring-1 ring-inset',
                  passed
                    ? 'bg-emerald-50/70 text-emerald-800 ring-emerald-600/15'
                    : 'bg-red-50 text-red-700 ring-red-600/20',
                )}
              >
                {passed ? <Check className="size-2.5" aria-hidden /> : <X className="size-2.5" aria-hidden />}
                {p.code}
                {passed && score != null ? ` (${score.toFixed(1)})` : ''}
              </span>
            );
          })}
        </div>
      )}
    </article>
  );
}

export function StudyPlanReviewCourses({
  detail,
  courseByCode,
  passedByCode,
}: StudyPlanReviewCoursesProps) {
  const groups = groupPlanCoursesBySemester(detail.plan.courses);
  const multiTerm = groups.length > 1;
  const [activeTerm, setActiveTerm] = useState<string>('ALL');

  const validTerm =
    activeTerm !== 'ALL' && groups.some((g) => g.semesterCode === activeTerm) ? activeTerm : 'ALL';
  const visibleGroups = validTerm === 'ALL' ? groups : groups.filter((g) => g.semesterCode === validTerm);

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft px-3.5 py-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
          Requested courses ({detail.plan.courses.length})
        </h3>

        {multiTerm && (
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filter by semester">
            <button
              type="button"
              role="tab"
              aria-selected={validTerm === 'ALL'}
              onClick={() => setActiveTerm('ALL')}
              className={cn(
                'h-6 rounded px-2 text-[11px] font-semibold transition-colors',
                validTerm === 'ALL'
                  ? 'bg-brand text-white'
                  : 'bg-surface-page text-ink-secondary hover:text-ink-primary',
              )}
            >
              All
            </button>
            {groups.map((g) => {
              const code = g.semesterCode ?? 'Other';
              const active = validTerm === code;
              return (
                <button
                  key={code}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTerm(code)}
                  className={cn(
                    'h-6 rounded px-2 font-mono text-[11px] font-semibold transition-colors',
                    active ? 'bg-brand text-white' : 'bg-surface-page text-ink-secondary hover:text-ink-primary',
                  )}
                >
                  {code}
                </button>
              );
            })}
          </div>
        )}
      </header>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-surface-page/50 p-3.5">
        {visibleGroups.map((group) => (
          <div key={group.semesterCode ?? 'all'} className="space-y-2">
            {group.semesterCode && (
              <div className="flex items-center justify-between border-b border-line pb-1">
                <span className="font-mono text-xs font-semibold text-ink-primary">{group.semesterCode}</span>
                <span className="text-[11px] tabular-nums text-ink-muted">
                  {group.courses.length} {group.courses.length === 1 ? 'course' : 'courses'} · {group.credits} cr
                </span>
              </div>
            )}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {group.courses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  courseByCode={courseByCode}
                  passedByCode={passedByCode}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
