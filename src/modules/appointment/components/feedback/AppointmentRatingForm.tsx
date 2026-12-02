// Appointment rating form (4 required star criteria + optional comment).

import { useState } from 'react';
import { LockSimple, Star } from '@phosphor-icons/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { appointmentService, type AppointmentRatingInput } from '../../services/appointmentService';
import { RATING_CRITERIA, SubmittedRatingCard } from './SubmittedRatingCard';

export function AppointmentRatingForm({
  appointmentId,
  role,
  bare = false,
  disabled = false,
  disabledReason,
}: {
  appointmentId: string;
  role: 'student' | 'advisor';
  bare?: boolean;
  disabled?: boolean;
  disabledReason?: string | null;
}) {
  const [values, setValues] = useState<AppointmentRatingInput>({
    overall: 0,
    criterion1: 0,
    criterion2: 0,
    criterion3: 0,
    comment: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const qc = useQueryClient();
  const ratings = useQuery({
    queryKey: ['appointment-rating', appointmentId, role],
    queryFn: () => appointmentService.getRatings(appointmentId, role),
  });
  const mutation = useMutation({
    mutationFn: () => appointmentService.submitRating(appointmentId, role, values),
    onSuccess: () => {
      setSubmitted(true);
      qc.invalidateQueries({ queryKey: ['appointment-rating', appointmentId] });
    },
    onError: () => toast.error('Rating could not be submitted. It may already have been sent.'),
  });

  const counterpart = role === 'advisor' ? ratings.data?.counterpartRating : null;
  const shownRating = ratings.data?.myRating ?? (submitted ? values : null);
  if (shownRating) {
    return (
      <div className="space-y-2">
        <SubmittedRatingCard rating={shownRating} role={role} />
        {counterpart && (
          <p className="rounded-md border border-line bg-white p-3 text-sm text-ink-secondary">
            Student feedback: {counterpart.overall}/5
          </p>
        )}
      </div>
    );
  }

  const criteria = RATING_CRITERIA[role];
  const keys = ['criterion1', 'criterion2', 'criterion3'] as const;
  const ratedCount = [values.overall, values.criterion1, values.criterion2, values.criterion3].filter((v) => v >= 1).length;
  const allStarsRated = ratedCount === 4;

  return (
    <section
      className={
        bare
          ? 'space-y-2.5'
          : 'space-y-2.5 rounded-lg border border-line bg-white p-3'
      }
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Feedback</p>
          <h3 className="text-sm font-semibold text-ink-primary">Rate this appointment</h3>
          {/* Up top, so the reason is always visible even when the column is short. */}
          {disabled && disabledReason && <p className="mt-0.5 text-xs text-ink-muted">{disabledReason}</p>}
        </div>
        <span
          className={
            'inline-flex shrink-0 items-center gap-1 rounded-sm bg-surface-page px-1.5 py-0.5 text-[11px] font-medium ' +
            'tabular-nums text-ink-muted ring-1 ring-inset ring-line'
          }
        >
          {disabled ? (
            <>
              <LockSimple className="size-3" aria-hidden />
              Locked
            </>
          ) : (
            `${ratedCount}/4 required`
          )}
        </span>
      </div>
      <div className={`divide-y divide-line-soft rounded-md border border-line-soft bg-white px-3 ${disabled ? 'opacity-60' : ''}`}>
        {[['overall', 'Overall'], ...criteria.map((label, i) => [keys[i], label])].map(([key, label]) => (
          <div key={key} className="flex items-center justify-between gap-3 py-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {label} <span className="text-red-600" aria-hidden="true">*</span>
            </span>
            <div className="flex" role="group" aria-label={`${label} rating`} aria-required="true">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  type="button"
                  disabled={disabled}
                  aria-label={`${label}: ${score} stars`}
                  aria-pressed={values[key as keyof AppointmentRatingInput] === score}
                  onClick={() => setValues((current) => ({ ...current, [key]: score }))}
                  className="rounded-sm p-1 text-brand focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed"
                >
                  <Star
                    className="size-4"
                    weight={Number(values[key as keyof AppointmentRatingInput]) >= score ? 'fill' : 'light'}
                    aria-hidden
                  />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {/* While locked, the comment and submit add height without being usable: show them once it opens. */}
      {!disabled && (
        <>
          <label className="flex flex-col gap-1 text-xs font-medium text-ink-secondary">
            <span>Comment</span>
            <textarea
              value={values.comment}
              disabled={disabled}
              onChange={(event) => setValues((current) => ({ ...current, comment: event.target.value }))}
              rows={2}
              maxLength={1000}
              placeholder="Share any additional feedback..."
              className={
                'w-full resize-none rounded-md border border-line bg-white px-3 py-2 text-xs text-ink-primary ' +
                'placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15 ' +
                'disabled:cursor-not-allowed disabled:bg-surface-page disabled:opacity-60'
              }
            />
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={disabled || mutation.isPending || !allStarsRated}
              onClick={() => mutation.mutate()}
              className={
                'h-8 rounded-md bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-hover ' +
                'disabled:cursor-not-allowed disabled:opacity-50'
              }
            >
              {mutation.isPending ? 'Submitting…' : 'Submit rating'}
            </button>
          </div>
        </>
      )}
      {counterpart && (
        <p className="rounded-md bg-surface-page p-2 text-sm">Student feedback: {counterpart.overall}/5</p>
      )}
    </section>
  );
}
