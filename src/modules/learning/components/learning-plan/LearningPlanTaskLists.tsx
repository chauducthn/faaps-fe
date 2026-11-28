// Open and completed task lists for LearningPlanTaskBoard.

import { CalendarBlank as CalendarDays, CheckCircle as CircleCheckBig, ListChecks as ListTodo } from '@phosphor-icons/react';
import type { CoursePlan } from '../../../academic/services/studentAcademicService';
import { LearningPlanTaskRow } from './LearningPlanTaskRow';
import { studentSectionTitleClass } from '@/shared/components/learning/studentStyles';

type CoursePlanTask = CoursePlan['tasks'][number];

interface LearningPlanTaskListsProps {
  tasks: CoursePlanTask[];
  openTasks: CoursePlanTask[];
  doneTasks: CoursePlanTask[];
  today: string;
  busy: boolean;
  onToggleTask: (taskId: string, nextCompleted: boolean) => void;
  onEditTask: (index: number) => void;
  onDeleteTask: (index: number) => void;
}

export function LearningPlanTaskLists({
  tasks,
  openTasks,
  doneTasks,
  today,
  busy,
  onToggleTask,
  onEditTask,
  onDeleteTask,
}: LearningPlanTaskListsProps) {
  return (
    <>
      {tasks.length === 0 ? (
        <p className="px-5 py-8 text-center text-[13px] text-ink-muted">No tasks in this plan version.</p>
      ) : (
        <div>
          <div className="flex items-center gap-2 px-4 pt-4 sm:px-5">
            <ListTodo className="size-4 text-brand" aria-hidden />
            <h3 className={studentSectionTitleClass}>
              To do <span className="font-medium tabular-nums text-ink-subtle">({openTasks.length})</span>
            </h3>
          </div>
          {openTasks.length === 0 ? (
            <p className="px-4 py-4 text-[13px] text-ink-muted sm:px-5">
              Everything is checked off. Add a new task to keep the momentum.
            </p>
          ) : (
            <ul className="mt-1 divide-y divide-line-soft">
              {openTasks.map((task) => {
                const index = tasks.findIndex((t) => t.id === task.id);
                return (
                  <LearningPlanTaskRow
                    key={task.id}
                    task={task}
                    today={today}
                    disabled={busy}
                    onToggle={() => onToggleTask(task.id, true)}
                    onEdit={() => onEditTask(index)}
                    onDelete={() => onDeleteTask(index)}
                  />
                );
              })}
            </ul>
          )}

          <div className="mt-2 flex items-center gap-2 border-t border-line-soft bg-surface-sunken px-4 pt-4 sm:px-5">
            <CircleCheckBig className="size-4 text-emerald-600" aria-hidden />
            <h3 className={studentSectionTitleClass}>
              Completed <span className="font-medium tabular-nums text-ink-subtle">({doneTasks.length})</span>
            </h3>
          </div>
          {doneTasks.length === 0 ? (
            <p className="bg-surface-sunken px-4 py-4 text-[13px] text-ink-muted sm:px-5">
              Nothing completed yet — check off a task above to see it here.
            </p>
          ) : (
            <ul className="divide-y divide-line-soft bg-surface-sunken pb-2">
              {doneTasks.map((task) => {
                const index = tasks.findIndex((t) => t.id === task.id);
                return (
                  <LearningPlanTaskRow
                    key={task.id}
                    task={task}
                    today={today}
                    disabled={busy}
                    onToggle={() => onToggleTask(task.id, false)}
                    onEdit={() => onEditTask(index)}
                    onDelete={() => onDeleteTask(index)}
                  />
                );
              })}
            </ul>
          )}
        </div>
      )}

      <p className="flex items-center gap-1.5 px-4 py-3 text-[12px] text-ink-subtle sm:px-5">
        <CalendarDays className="size-3.5" aria-hidden="true" />
        Overdue tasks are highlighted in red so nothing slips past its deadline.
      </p>
    </>
  );
}
