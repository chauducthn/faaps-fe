// Compact required rating criteria box for AdvisorReportRatingForm.

import { Star } from '@phosphor-icons/react';
import type { AppointmentRatingInput } from '../../services/appointmentService';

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
  ratedCount: number;
  alreadyRated: boolean;
  counterpartSummary?: string | null;
  onChange: (next: AppointmentRatingInput) => void;
}

export function AdvisorRatingScoresBox({
  values,
  ratedCount,
  alreadyRated,
  counterpartSummary,
  onChange,
}: RatingScoresBoxProps) {
  return (
    <div className="flex min-h-0 flex-col gap-1">
      <div className="flex h-7 shrink-0 items-center justify-between gap-2">
        <span className="text-xs font-medium text-ink-secondary">
          Rate this appointment {!alreadyRated && <span className="text-red-600" aria-hidden="true">*</span>}
        </span>
        {alreadyRated ? (
          <span
            className={
              'rounded-sm bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium ' +
              'text-emerald-700 ring-1 ring-inset ring-emerald-600/15'
            }
          >
            Submitted
          </span>
        ) : (
          <span
            className={
              'rounded-sm bg-surface-page px-1.5 py-0.5 text-[11px] font-medium ' +
              'tabular-nums text-ink-muted ring-1 ring-inset ring-line'
            }
          >
            {ratedCount}/4 required
          </span>
        )}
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
              <span className="text-xs font-medium text-ink-secondary">
                {label} <span className="text-red-600" aria-hidden="true">*</span>
              </span>
              <div className="flex items-center" role="group" aria-label={`${label} rating`} aria-required="true">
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
