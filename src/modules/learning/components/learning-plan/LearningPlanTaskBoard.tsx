// Learning tasks panel for the selected course in StudentLearningPlan.

import { BookOpenText as BookOpenCheck, ListChecks, Plus } from '@phosphor-icons/react';
import type { CoursePlan, CurriculumCourse } from '../../../academic/services/studentAcademicService';
import { LearningPlanTaskLists } from './LearningPlanTaskLists';
import {
  studentEyebrowClass,
  studentInputClass,
  studentPrimaryButtonClass,
  studentProgressFillClass,
  studentProgressTrackClass,
} from '@/shared/components/learning/studentStyles';

type CoursePlanTask = CoursePlan['tasks'][number];

interface LearningPlanTaskBoardProps {
  isLoading: boolean;
  activeCourse: CurriculumCourse | null;
  activePlan: CoursePlan | null;
  tasks: CoursePlanTask[];
  openTasks: CoursePlanTask[];
  doneTasks: CoursePlanTask[];
  completed: number;
  percent: number;
  goal: string;
  goalTouched: boolean;
  today: string;
  busy: boolean;
  savingGoal: boolean;
  onNewTask: () => void;
  onGoalChange: (value: string) => void;
  onSaveGoal: () => void;
  onToggleTask: (taskId: string, nextCompleted: boolean) => void;
  onEditTask: (index: number) => void;
  onDeleteTask: (index: number) => void;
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
  goal,
  goalTouched,
  today,
  busy,
  savingGoal,
  onNewTask,
  onGoalChange,
  onSaveGoal,
  onToggleTask,
  onEditTask,
  onDeleteTask,
}: LearningPlanTaskBoardProps) {
  return (
    <section aria-label="Learning tasks" className="overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
      {isLoading ? (
        <div className="space-y-3 p-5">
          <div className="h-5 w-1/3 animate-pulse rounded-sm bg-line-soft" />
          <div className="h-2.5 w-full animate-pulse rounded-full bg-line-soft" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-md bg-line-soft" />
          ))}
        </div>
      ) : !activeCourse ? (
        <div className="flex flex-col items-center gap-2 px-5 py-14 text-center">
          <span className="flex size-11 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
            <BookOpenCheck className="size-5" aria-hidden />
          </span>
          <p className="text-sm font-semibold tracking-tight text-ink-primary">No courses to plan for yet</p>
          <p className="max-w-sm text-[13px] text-ink-muted">
            Once your curriculum is assigned, pick a course here and break it into learning tasks.
          </p>
        </div>
      ) : (
        <>
          <div className="border-b border-line-soft px-4 py-4 sm:px-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className={studentEyebrowClass}>{activeCourse.code}</p>
                <h2 className="mt-0.5 text-base font-semibold tracking-tight text-ink-primary">{activeCourse.name}</h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-muted">
                  <span>{activeCourse.credits > 0 ? `${activeCourse.credits} credits` : 'Course plan'}</span>
                  {activePlan && <span className="text-ink-subtle">· Version {activePlan.header.version}</span>}
                </p>
              </div>
              {activePlan && (
                <button
                  type="button"
                  onClick={onNewTask}
                  disabled={busy || tasks.length >= 100}
                  className={studentPrimaryButtonClass}
                >
                  <Plus className="size-4" aria-hidden />
                  New task
                </button>
              )}
            </div>

            {activePlan && (
              <div className="mt-4">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-semibold text-ink-primary">
                    {completed} of {tasks.length} tasks completed
                  </span>
                  <span className="font-semibold tabular-nums text-brand-ink">{percent}%</span>
                </div>
                <div
                  className={`${studentProgressTrackClass} mt-1.5`}
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Progress for ${activeCourse.code}`}
                >
                  <div className={studentProgressFillClass} style={{ width: `${percent}%` }} />
                </div>
              </div>
            )}
          </div>

          {!activePlan ? (
            <div className="flex flex-col items-center gap-2 px-5 py-14 text-center">
              <span className="flex size-11 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
                <ListChecks className="size-5" aria-hidden />
              </span>
              <p className="text-sm font-semibold tracking-tight text-ink-primary">No tasks for {activeCourse.code} yet</p>
              <p className="max-w-sm text-[13px] text-ink-muted">
                Create your first task — a title, an optional deadline and a study link — to start this course plan.
              </p>
              <button
                type="button"
                onClick={onNewTask}
                disabled={busy}
                className={`${studentPrimaryButtonClass} mt-2`}
              >
                <Plus className="size-4" aria-hidden />
                Create first task
              </button>
            </div>
          ) : (
            <>
              <div className="border-b border-line-soft px-4 py-3 sm:px-5">
                <label htmlFor="learning-goal" className={studentEyebrowClass}>
                  Learning goal
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="learning-goal"
                    value={goal}
                    maxLength={10000}
                    disabled={busy}
                    onChange={(e) => onGoalChange(e.target.value)}
                    placeholder="Example: Master OOP and score 8+ on the final"
                    className={studentInputClass()}
                  />
                  {goalTouched && (
                    <button
                      type="button"
                      disabled={busy || goal.trim() === (activePlan.header.learningGoal ?? '')}
                      onClick={onSaveGoal}
                      className="inline-flex h-9 shrink-0 items-center rounded-md border border-brand/30 bg-white px-3 text-[13px] font-semibold text-brand-ink transition-colors hover:bg-brand-soft disabled:opacity-50"
                    >
                      {savingGoal ? 'Saving...' : 'Save goal'}
                    </button>
                  )}
                </div>
              </div>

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
            </>
          )}
        </>
      )}
    </section>
  );
}
