// Unified 2-column advisor Consultation Report & Rating form constrained to the modal height.

import { useId } from 'react';
import { AdvisorRatingScoresBox, FEEDBACK_INPUT_CLASS } from './AdvisorRatingFields';
import { useAdvisorReportForm } from './useAdvisorReportForm';

interface Props {
  appointmentId: string;
  /** Called after the report is saved, e.g. so a blocking prompt can close without waiting for a refetch. */
  onSubmitted?: () => void;
}

export function AdvisorReportRatingForm({ appointmentId, onSubmitted }: Props) {
  const form = useAdvisorReportForm(appointmentId, onSubmitted);
  const summaryId = useId();

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
        <div className="flex items-baseline gap-2.5">
          <h3 className="text-sm font-semibold tracking-tight text-ink-primary">Consultation report</h3>
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
            Session notes &amp; feedback
          </span>
        </div>
      </header>

      <div
        className={
          'grid min-h-0 flex-1 grid-rows-[minmax(0,1.2fr)_minmax(0,1fr)] ' +
          'gap-3 overflow-y-auto overscroll-contain p-4'
        }
      >
        <div className="grid min-h-0 grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex min-h-0 flex-col gap-1 text-xs font-medium text-ink-secondary">
            <div className="flex h-7 shrink-0 items-center justify-between gap-2">
              <label htmlFor={summaryId}>
                Summary <span className="text-red-600" aria-hidden="true">*</span>
              </label>
            </div>
            <textarea
              id={summaryId}
              value={form.summary}
              onChange={(e) => form.setSummary(e.target.value)}
              maxLength={5000}
              className={`${FEEDBACK_INPUT_CLASS} h-auto min-h-[112px] flex-1 resize-none py-2`}
            />
          </div>

          <AdvisorRatingScoresBox
            values={form.rating}
            ratedCount={form.ratedCount}
            alreadyRated={form.alreadyRated}
            counterpartSummary={form.counterpartSummary}
            onChange={form.setRating}
          />
        </div>

        <label className="flex min-h-0 flex-col gap-1 text-xs font-medium text-ink-secondary">
          <span className="flex h-5 shrink-0 items-center">Internal note</span>
          <textarea
            value={form.internalNote}
            onChange={(e) => form.setInternalNote(e.target.value)}
            maxLength={5000}
            className={`${FEEDBACK_INPUT_CLASS} h-auto min-h-[84px] flex-1 resize-none py-2`}
          />
        </label>
      </div>

      <footer
        className={
          'flex shrink-0 flex-wrap items-center justify-between gap-3 ' +
          'border-t border-line-soft bg-surface-page/40 px-4 py-2.5'
        }
      >
        <div className="flex min-w-0 items-center gap-3 text-xs text-ink-muted">
          {form.isLoading ? <span>Loading report…</span> : null}
          {form.ratingIncomplete ? (
            <span className="font-medium text-amber-700">Please rate all 4 required criteria to submit.</span>
          ) : form.counterpartSummary && !form.alreadyRated ? (
            <span className="truncate">{form.counterpartSummary}</span>
          ) : null}
          {form.revisions.length > 0 ? (
            <span className="shrink-0 tabular-nums text-ink-subtle">
              {form.revisions.length} {form.revisions.length === 1 ? 'revision' : 'revisions'}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          disabled={!form.summary.trim() || form.ratingIncomplete || form.isSubmitting}
          onClick={form.submitReport}
          className={
            'inline-flex h-9 items-center rounded-md bg-brand px-4 text-sm font-semibold text-white ' +
            'transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50'
          }
        >
          {form.isSubmitting ? 'Submitting…' : 'Submit report'}
        </button>
      </footer>
    </div>
  );
}
