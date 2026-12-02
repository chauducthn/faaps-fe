// Read-only view of a submitted appointment rating: what the rater actually said, not just "submitted".

import { Star } from '@phosphor-icons/react';
import type { AppointmentRatingInput } from '../../services/appointmentService';

type RaterRole = 'student' | 'advisor';

/** Criterion labels per rater, in criterion1..3 order; shared by the rating form and this card. */
export const RATING_CRITERIA: Record<RaterRole, readonly [string, string, string]> = {
  student: ['Helpfulness', 'Punctuality', 'Attitude'],
  advisor: ['Preparation', 'Cooperation', 'Punctuality'],
};

function Stars({ value, label }: { value: number; label: string }) {
  return (
    <span className="flex text-brand" role="img" aria-label={`${label}: ${value} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((score) => (
        <Star key={score} className="size-3.5" weight={value >= score ? 'fill' : 'light'} aria-hidden />
      ))}
    </span>
  );
}

export function SubmittedRatingCard({ rating, role }: { rating: AppointmentRatingInput; role: RaterRole }) {
  const [c1, c2, c3] = RATING_CRITERIA[role];
  const rows: [string, number][] = [
    ['Overall', rating.overall],
    [c1, rating.criterion1],
    [c2, rating.criterion2],
    [c3, rating.criterion3],
  ];
  return (
    <section className="space-y-2.5 rounded-lg border border-line bg-white p-4" aria-label="Your feedback">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink-primary">Your feedback</h3>
        <span className="text-xs font-semibold tabular-nums text-ink-secondary">{rating.overall}/5</span>
      </div>
      <dl className="divide-y divide-line-soft rounded-md border border-line-soft px-3">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 py-1.5">
            <dt className="text-xs text-ink-secondary">{label}</dt>
            <dd>
              <Stars value={value} label={label} />
            </dd>
          </div>
        ))}
      </dl>
      {rating.comment.trim() && (
        <p className="whitespace-pre-wrap rounded-md bg-surface-page px-3 py-2 text-xs text-ink-secondary">
          {rating.comment}
        </p>
      )}
    </section>
  );
}
