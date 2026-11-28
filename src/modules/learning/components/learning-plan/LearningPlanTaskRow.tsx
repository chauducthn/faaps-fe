// One row of the learning-plan task list: checkbox, content, deadline, resource link and row actions.
import {
  CalendarBlank as CalendarDays,
  Check,
  ArrowSquareOut as ExternalLink,
  PencilSimple as Pencil,
  Trash as Trash2,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { CoursePlan } from '../../../academic/services/studentAcademicService';

export type PlanTask = CoursePlan['tasks'][number];

export const formatDueDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

interface LearningPlanTaskRowProps {
  task: PlanTask;
  today: string;
  disabled: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function LearningPlanTaskRow({ task, today, disabled, onToggle, onEdit, onDelete }: LearningPlanTaskRowProps) {
  const overdue = !task.completed && !!task.dueDate && task.dueDate < today;

  return (
    <li className={cn('flex items-start gap-3 px-4 py-3.5 sm:px-5', task.completed && 'bg-surface-page')}>
      <button
        type="button"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={task.completed ? `Mark "${task.title}" as not completed` : `Mark "${task.title}" as completed`}
        disabled={disabled}
        onClick={onToggle}
        className={cn(
          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-sm border transition-colors',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
          'disabled:cursor-not-allowed disabled:opacity-50',
          task.completed ? 'border-brand bg-brand text-white' : 'border-line bg-white hover:border-brand',
        )}
      >
        {task.completed && <Check className="size-3.5" aria-hidden />}
      </button>

      <div className="min-w-0 flex-1">
        <p className={cn('text-sm font-semibold', task.completed ? 'text-ink-subtle line-through' : 'text-ink-primary')}>
          {task.title}
        </p>
        {task.description && (
          <p
            className={cn(
              'mt-1 break-words text-[13px] leading-relaxed',
              task.completed ? 'text-ink-subtle' : 'text-ink-muted',
            )}
          >
            {task.description}
          </p>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
          {task.dueDate ? (
            <span className={cn('inline-flex items-center gap-1', overdue ? 'font-semibold text-red-600' : 'text-ink-muted')}>
              <CalendarDays className="size-3.5" aria-hidden="true" />
              {overdue ? `Overdue · ${formatDueDate(task.dueDate)}` : `Due ${formatDueDate(task.dueDate)}`}
            </span>
          ) : (
            <span className="text-ink-subtle">No due date</span>
          )}
          {task.resourceUrl && (
            <a
              href={task.resourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex max-w-full items-center gap-1 font-medium text-brand-ink transition-colors hover:underline"
            >
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{task.resourceUrl.replace(/^https?:\/\//, '')}</span>
            </a>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onEdit}
          disabled={disabled}
          aria-label={`Edit "${task.title}"`}
          title="Edit task"
          className="rounded-md p-1.5 text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink-primary disabled:opacity-50"
        >
          <Pencil className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={disabled}
          aria-label={`Delete "${task.title}"`}
          title="Delete task"
          className="rounded-md p-1.5 text-ink-subtle transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>
    </li>
  );
}
