// Decision selector, feedback form, and sticky action bar for StudyPlanReviewPane.

import { cn } from '@/shared/lib/utils';
import { modalButtonClass } from '@/shared/components/ui/ModalParts';
import { studentLabelClass, studentTextareaClass } from '@/shared/components/learning/studentStyles';
import type { AdvisorStudyPlanDetail, StudyPlanDecision } from '../../types/study-plan';
import { formatStudyPlanStamp } from './groupPlanCourses';

const DECISIONS: { key: StudyPlanDecision; label: string; hint: string; active: string }[] = [
  {
    key: 'APPROVED',
    label: 'Approve',
    hint: 'Plan meets requirements',
    active: 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-emerald-600/20',
  },
  {
    key: 'NEEDS_REVISION',
    label: 'Needs revision',
    hint: 'Ask student to adjust & resubmit',
    active: 'border-amber-500 bg-amber-50 text-amber-900 ring-amber-600/20',
  },
  {
    key: 'REJECTED',
    label: 'Reject',
    hint: 'Plan cannot be accepted',
    active: 'border-red-500 bg-red-50 text-red-900 ring-red-600/20',
  },
];

export function StudyPlanDecisionForm({
  detail,
  decision,
  comment,
  onDecisionChange,
  onCommentChange,
}: {
  detail: AdvisorStudyPlanDetail;
  decision: StudyPlanDecision;
  comment: string;
  onDecisionChange: (decision: StudyPlanDecision) => void;
  onCommentChange: (comment: string) => void;
}) {
  const { header } = detail.plan;
  const isSubmitted = header.status === 'SUBMITTED';

  if (!isSubmitted) {
    return (
      <section className="space-y-2 rounded-lg border border-line bg-white p-3.5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Review outcome</h3>
          {header.reviewedAt && (
            <span className="text-[11px] text-ink-muted">{formatStudyPlanStamp(header.reviewedAt)}</span>
          )}
        </div>
        <p className="text-xs text-ink-secondary">
          This plan was marked{' '}
          <strong className="font-semibold text-ink-primary">
            {header.status.toLowerCase().replaceAll('_', ' ')}
          </strong>
          .
        </p>
        {header.reviewNotes ? (
          <p className="whitespace-pre-wrap rounded-md bg-surface-page px-3 py-2 text-xs text-ink-primary ring-1 ring-inset ring-line">
            {header.reviewNotes}
          </p>
        ) : (
          <p className="text-xs text-ink-muted">No written feedback was recorded.</p>
        )}
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-line bg-white p-3.5 shadow-2xs">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Your decision</h3>
      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Review decision">
        {DECISIONS.map((d) => {
          const selected = decision === d.key;
          return (
            <button
              key={d.key}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onDecisionChange(d.key)}
              className={cn(
                'rounded-md border px-3 py-2 text-left ring-1 ring-inset transition-colors',
                selected
                  ? d.active
                  : 'border-line bg-white text-ink-secondary ring-transparent hover:border-ink-subtle/50',
              )}
            >
              <span className="block text-xs font-semibold tracking-tight">{d.label}</span>
              <span className={cn('block text-[11px]', selected ? 'opacity-90' : 'text-ink-muted')}>{d.hint}</span>
            </button>
          );
        })}
      </div>

      <label className={cn(studentLabelClass, 'mt-3 mb-0 text-xs')} htmlFor="review-comment">
        Feedback to student {decision !== 'APPROVED' && <span className="text-red-600">(required)</span>}
      </label>
      <textarea
        id="review-comment"
        rows={3}
        maxLength={10000}
        value={comment}
        onChange={(e) => onCommentChange(e.target.value)}
        placeholder={
          decision === 'APPROVED'
            ? 'Optional feedback or encouragement for this plan...'
            : 'Explain which courses or semesters should be adjusted...'
        }
        className={cn(studentTextareaClass(), 'mt-1.5 text-xs')}
      />

      {header.reviewNotes && (
        <p className="mt-2.5 rounded-md bg-surface-page px-2.5 py-2 text-[11px] text-ink-secondary ring-1 ring-inset ring-line">
          <span className="font-semibold text-ink-primary">Previous note: </span>
          {header.reviewNotes}
        </p>
      )}
    </section>
  );
}

export function StudyPlanReviewFooter({
  status,
  decision,
  comment,
  errorMessage,
  isSubmitting,
  onReset,
  onSubmit,
}: {
  status: string | undefined;
  decision: StudyPlanDecision;
  comment: string;
  errorMessage?: string;
  isSubmitting: boolean;
  onReset: () => void;
  onSubmit: () => void;
}) {
  if (status !== 'SUBMITTED') return null;

  const missingComment = decision !== 'APPROVED' && !comment.trim();
  const actionLabel =
    decision === 'APPROVED' ? 'approval' : decision === 'REJECTED' ? 'rejection' : 'revision request';
  const hasDraft = decision !== 'APPROVED' || comment.trim().length > 0;

  return (
    <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line-soft bg-white px-4 py-3">
      <p className={cn('text-xs', errorMessage ? 'font-medium text-red-600' : 'text-ink-muted')}>
        {errorMessage
          ? errorMessage
          : missingComment
            ? 'Add written feedback above before submitting this decision.'
            : 'Review courses and prerequisites before confirming.'}
      </p>
      <div className="flex items-center gap-2">
        {hasDraft && (
          <button type="button" onClick={onReset} disabled={isSubmitting} className={modalButtonClass('secondary')}>
            Reset
          </button>
        )}
        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting || missingComment}
          className={modalButtonClass('primary')}
        >
          {isSubmitting ? 'Saving…' : `Confirm ${actionLabel}`}
        </button>
      </div>
    </footer>
  );
}
