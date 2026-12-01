// Compact rating criteria box and action-items box for AdvisorReportRatingForm.

import { Plus, Star, Trash } from '@phosphor-icons/react';
import type { AppointmentActionItem, AppointmentRatingInput } from '../../services/appointmentService';

export const FEEDBACK_INPUT_CLASS =
  'h-9 w-full rounded-md border border-line bg-white px-3 text-sm text-ink-primary ' +
  'placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';

const CRITERIA = [
  ['overall', 'Overall'],
  ['criterion1', 'Preparation'],
  ['criterion2', 'Cooperation'],
  ['criterion3', 'Punctuality'],
] as const;

interface RatingScoresBoxProps {
  values: AppointmentRatingInput;
  alreadyRated: boolean;
  counterpartSummary?: string | null;
  onChange: (next: AppointmentRatingInput) => void;
}

export function AdvisorRatingScoresBox({
  values,
  alreadyRated,
  counterpartSummary,
  onChange,
}: RatingScoresBoxProps) {
  return (
    <div className="flex min-h-0 flex-col gap-1">
      <div className="flex h-5 shrink-0 items-center justify-between">
        <span className="text-xs font-medium text-ink-secondary">Rate this appointment</span>
        {alreadyRated ? (
          <span
            className={
              'rounded-sm bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium ' +
              'text-emerald-700 ring-1 ring-inset ring-emerald-600/15'
            }
          >
            Submitted
          </span>
        ) : null}
      </div>

      {alreadyRated ? (
        <div
          className={
            'flex min-h-[112px] flex-1 flex-col justify-center gap-1.5 rounded-md ' +
            'border border-line bg-surface-page px-3.5 py-2 text-xs'
          }
        >
          <p role="status" className="font-medium text-emerald-700">
            Your rating has been submitted.
          </p>
          {counterpartSummary ? (
            <p className="text-ink-secondary">{counterpartSummary}</p>
          ) : (
            <p className="text-ink-muted">You can still update and re-submit the consultation report.</p>
          )}
        </div>
      ) : (
        <div
          className={
            'flex min-h-[112px] flex-1 flex-col justify-between divide-y ' +
            'divide-line-soft rounded-md border border-line bg-white px-3'
          }
        >
          {CRITERIA.map(([key, label]) => (
            <div key={key} className="flex flex-1 items-center justify-between gap-3">
              <span className="text-xs font-medium text-ink-secondary">{label}</span>
              <div className="flex items-center" role="group" aria-label={`${label} rating`}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    aria-label={`${label}: ${score} stars`}
                    aria-pressed={values[key] === score}
                    onClick={() => onChange({ ...values, [key]: score })}
                    className="rounded-sm p-0.5 text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                  >
                    <Star className="size-4" weight={values[key] >= score ? 'fill' : 'light'} aria-hidden />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface ActionItemsBoxProps {
  items: AppointmentActionItem[];
  onChange: (next: AppointmentActionItem[]) => void;
}

export function ActionItemsBox({ items, onChange }: ActionItemsBoxProps) {
  return (
    <div className="flex min-h-0 flex-col gap-1">
      <div className="flex h-5 shrink-0 items-center justify-between">
        <span className="text-xs font-medium text-ink-secondary">Action items</span>
        <button
          type="button"
          onClick={() => onChange([...items, { content: '', dueDate: '' }])}
          className={
            'inline-flex h-5 items-center gap-1 rounded-sm border border-line bg-white px-2 text-[11px] ' +
            'font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary'
          }
        >
          <Plus className="size-3" aria-hidden />
          Add item
        </button>
      </div>

      <div
        className={
          'min-h-[68px] flex-1 space-y-1.5 overflow-y-auto overscroll-contain ' +
          'rounded-md border border-line bg-surface-page/50 p-2'
        }
      >
        {items.length === 0 ? (
          <p className="flex h-full min-h-[50px] items-center justify-center text-xs text-ink-subtle">
            No action items yet. Click Add item to assign next steps.
          </p>
        ) : (
          items.map((item, index) => (
            <div key={index} className="grid gap-1.5 sm:grid-cols-[minmax(0,1fr)_132px_32px]">
              <input
                aria-label={`Action item ${index + 1}`}
                value={item.content}
                maxLength={500}
                onChange={(e) =>
                  onChange(items.map((row, i) => (i === index ? { ...row, content: e.target.value } : row)))
                }
                placeholder="Next step"
                className={`${FEEDBACK_INPUT_CLASS} h-8 text-xs`}
              />
              <input
                aria-label={`Action item ${index + 1} due date`}
                type="date"
                value={item.dueDate}
                onChange={(e) =>
                  onChange(items.map((row, i) => (i === index ? { ...row, dueDate: e.target.value } : row)))
                }
                className={`${FEEDBACK_INPUT_CLASS} h-8 text-xs`}
              />
              <button
                type="button"
                aria-label={`Remove action item ${index + 1}`}
                onClick={() => onChange(items.filter((_, i) => i !== index))}
                className="inline-flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover"
              >
                <Trash className="size-3.5" aria-hidden />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
