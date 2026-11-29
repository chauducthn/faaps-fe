// The two right-hand columns of StudentLearningPlan for the selected course, each a card that scrolls on its own:
// the course (the student's goals, the roadmap note, materials, details) and the tasks, which switch to grades.

import { useState } from 'react';
import { BookOpenText as BookOpenCheck, ListChecks, Plus } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { CoursePlan, CurriculumCourse } from '../../../academic/services/studentAcademicService';
import { CourseGradesPanel } from './CourseGradesPanel';
import { LearningPlanCourseOverview } from './LearningPlanCourseOverview';
import { LearningPlanGoals } from './LearningPlanGoals';
import { LearningPlanTaskLists } from './LearningPlanTaskLists';
import {
  studentEyebrowClass,
  studentPaneClass,
  studentPaneScrollClass,
  studentPrimaryButtonClass,
  studentProgressFillClass,
  studentProgressTrackClass,
  studentSegmentClass,
  studentSegmentListClass,
} from '@/shared/components/learning/studentStyles';

type CoursePlanTask = CoursePlan['tasks'][number];
type View = 'tasks' | 'grades';

interface LearningPlanTaskBoardProps {
  isLoading: boolean;
  activeCourse: CurriculumCourse | null;
  activePlan: CoursePlan | null;
  tasks: CoursePlanTask[];
  openTasks: CoursePlanTask[];
  doneTasks: CoursePlanTask[];
  completed: number;
  percent: number;
  goals: string[];
  today: string;
  busy: boolean;
  onNewTask: () => void;
  onSaveGoals: (next: string[]) => void;
  onToggleTask: (taskId: string, nextCompleted: boolean) => void;
  onEditTask: (index: number) => void;
  onDeleteTask: (index: number) => void;
  /** Opens another course (a prerequisite or a course that needs this one). */
  onOpenCourse: (code: string) => void;
}

export function LearningPlanTaskBoard({
  isLoading,
  activeCourse,
  activePlan,
  tasks,
  openTasks,
  doneTasks,
  completed,
  percent,
  goals,
  today,
  busy,
  onNewTask,
  onSaveGoals,
  onToggleTask,
  onEditTask,
  onDeleteTask,
  onOpenCourse,
}: LearningPlanTaskBoardProps) {
  const [view, setView] = useState<View>('tasks');

  if (isLoading || !activeCourse) {
    return (
      <section aria-label="Course plan" className={cn(studentPaneClass, 'lg:col-span-2')}>
        {isLoading ? (
          <div className="space-y-3 p-5">
            <div className="h-5 w-1/3 animate-pulse rounded-sm bg-line-soft" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-md bg-line-soft" />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 px-5 py-14 text-center">
            <span className="flex size-11 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
              <BookOpenCheck className="size-5" aria-hidden />
            </span>
            <p className="text-sm font-semibold tracking-tight text-ink-primary">No courses to plan for yet</p>
            <p className="max-w-sm text-[13px] text-ink-muted">
              Once your curriculum is assigned, pick a course here and break it into learning tasks.
            </p>
          </div>
        )}
      </section>
    );
  }

  return (
    <>
      {/* Middle column: the course and the student's goals for it. */}
      <section aria-label="Course details" className={studentPaneClass}>
        <div className="flex shrink-0 items-center gap-2.5 border-b border-line-soft px-4 py-2.5">
          <span className="shrink-0 rounded-sm bg-brand-soft px-1.5 py-0.5 font-mono text-[12px] font-semibold text-brand-ink ring-1 ring-inset ring-brand/20">
            {activeCourse.code}
          </span>
          <h2 className="min-w-0 truncate text-[15px] font-semibold tracking-tight text-ink-primary" title={activeCourse.name}>
            {activeCourse.name}
          </h2>
          {activeCourse.credits > 0 && (
            <span className="shrink-0 text-[12px] text-ink-muted">{activeCourse.credits} cr</span>
          )}
        </div>
        <div className={studentPaneScrollClass}>
          {activePlan ? (
            <div className="border-b border-line-soft">
              <LearningPlanGoals goals={goals} busy={busy} onSave={onSaveGoals} />
            </div>
          ) : (
            <p className="border-b border-line-soft px-4 py-3 text-[12px] text-ink-muted">
              <span className={cn(studentEyebrowClass, 'mr-2')}>Goals</span>
              Add a first task to start this plan, then set your goals here.
            </p>
          )}
          <div className="p-4">
            <LearningPlanCourseOverview code={activeCourse.code} onOpenCourse={onOpenCourse} />
          </div>
        </div>
      </section>

      {/* Right column: the tasks, or the grades. */}
      <section aria-label={view === 'tasks' ? 'Tasks' : 'Grades'} className={studentPaneClass}>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-2">
          <div className="flex items-center gap-3">
            <div className={cn(studentSegmentListClass, 'h-8')} role="tablist" aria-label="Tasks or grades">
              {(['tasks', 'grades'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={view === v}
                  onClick={() => setView(v)}
                  className={cn(studentSegmentClass(view === v), 'px-2.5 text-xs')}
                >
                  {v === 'tasks' ? 'Tasks' : 'Grades'}
                </button>
              ))}
            </div>
            {view === 'tasks' && activePlan && (
              <span className="hidden items-center gap-2 text-[12px] xl:inline-flex">
                <span
                  className={cn(studentProgressTrackClass, 'w-16')}
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Progress for ${activeCourse.code}`}
                >
                  <span className={cn(studentProgressFillClass, 'block')} style={{ width: `${percent}%` }} />
                </span>
                <span className="tabular-nums text-ink-muted">
                  {completed}/{tasks.length}
                </span>
              </span>
            )}
          </div>
          {view === 'tasks' && (
            <button
              type="button"
              onClick={onNewTask}
              disabled={busy || tasks.length >= 100}
              className={cn(studentPrimaryButtonClass, 'h-8')}
            >
              <Plus className="size-4" aria-hidden />
              {activePlan ? 'New task' : 'First task'}
            </button>
          )}
        </div>
        <div className={studentPaneScrollClass}>
          {view === 'grades' ? (
            <CourseGradesPanel courseId={activeCourse.courseId} />
          ) : !activePlan ? (
            <div className="m-4 flex items-start gap-3 rounded-lg border border-dashed border-line px-4 py-3">
              <ListChecks className="mt-0.5 size-5 shrink-0 text-ink-subtle" aria-hidden />
              <p className="text-[13px] text-ink-muted">
                <span className="font-semibold text-ink-primary">No tasks yet.</span> Break the course into steps with a
                deadline and a study link each.
              </p>
            </div>
          ) : (
            <LearningPlanTaskLists
              tasks={tasks}
              openTasks={openTasks}
              doneTasks={doneTasks}
              today={today}
              busy={busy}
              onToggleTask={onToggleTask}
              onEditTask={onEditTask}
              onDeleteTask={onDeleteTask}
            />
          )}
        </div>
      </section>
    </>
  );
}
