// Mobile course picker and desktop course sidebar for StudentLearningPlan.

import { cn } from '@/shared/lib/utils';
import type { CoursePlan, CurriculumCourse } from '../../../academic/services/studentAcademicService';
import { studentEyebrowClass } from '@/shared/components/learning/studentStyles';
import { StudentSelect } from '../StudentSelect';

interface LearningPlanCourseSidebarProps {
  options: CurriculumCourse[];
  plans: CoursePlan[];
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

export function LearningPlanCourseSidebar({
  options,
  plans,
  selectedCourseId,
  isLoading,
  isError,
  onSelect,
  onRetry,
}: LearningPlanCourseSidebarProps) {
  return (
    <section aria-label="Enrolled courses" className="hidden rounded-lg border border-line bg-white shadow-2xs lg:block">
      <div className="border-b border-line-soft px-4 py-3">
        <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Your courses</h2>
        <p className="mt-0.5 text-[12px] text-ink-muted">
          {options.length > 0 ? `${options.length} enrolled` : 'No courses yet'}
        </p>
      </div>
      {isLoading ? (
        <ul className="space-y-2 p-4">
          {Array.from({ length: 4 }).map((_, i) => (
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
          No enrolled courses yet. Once your curriculum is assigned, your courses will appear here.
        </p>
      ) : (
        <ul className="max-h-[480px] space-y-1 overflow-y-auto p-2">
          {options.map((course) => {
            const plan = plans.find((p) => p.header.courseId === course.courseId);
            const done = plan?.tasks.filter((t) => t.completed).length ?? 0;
            const total = plan?.tasks.length ?? 0;
            const selected = course.courseId === selectedCourseId;
            return (
              <li key={course.courseId}>
                <button
                  type="button"
                  onClick={() => onSelect(course.courseId)}
                  aria-current={selected ? 'true' : undefined}
                  className={cn(
                    'block w-full rounded-md border px-3 py-2.5 text-left transition-colors',
                    selected
                      ? 'border-brand/30 bg-brand-soft'
                      : 'border-transparent hover:bg-surface-hover',
                  )}
                >
                  <p className="font-mono text-[13px] font-semibold text-ink-primary">{course.code}</p>
                  <p className="mt-0.5 truncate text-[12px] text-ink-muted">{course.name}</p>
                  {plan ? (
                    <p className="mt-1 text-[11px] font-semibold tabular-nums text-brand-ink">
                      {done}/{total} completed
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-ink-subtle">No plan yet</p>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
