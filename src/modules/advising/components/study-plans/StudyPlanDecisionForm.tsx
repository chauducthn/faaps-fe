// Decision selector, feedback form, and action footer for StudyPlanReviewModal.

import { cn } from '@/shared/lib/utils';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import {
  studentEyebrowClass,
  studentLabelClass,
  studentPrimaryButtonClass,
  studentSecondaryButtonClass,
  studentTextareaClass,
} from '@/shared/components/learning/studentStyles';
import type { StudyPlanDecision } from '../../types/study-plan';

const DECISIONS: { key: StudyPlanDecision; label: string; hint: string; active: string }[] = [
  {
    key: 'APPROVED',
    label: 'Approve',
    hint: 'Plan meets all requirements',
    active: 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-emerald-600/20',
  },
  {
    key: 'NEEDS_REVISION',
    label: 'Needs revision',
    hint: 'Ask the student to fix & resubmit',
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
  status,
  decision,
  comment,
  onDecisionChange,
  onCommentChange,
}: {
  status: string;
  decision: StudyPlanDecision;
  comment: string;
  onDecisionChange: (decision: StudyPlanDecision) => void;
  onCommentChange: (comment: string) => void;
}) {
  if (status !== 'SUBMITTED') {
    return (
      <InlineAlert tone="neutral" role="status">
        This plan is {status.toLowerCase().replaceAll('_', ' ')} — decisions are locked.
      </InlineAlert>
    );
  }

  return (
    <div className="rounded-lg border border-line bg-white p-4 sm:p-5">
      <h3 className={studentEyebrowClass}>Your decision</h3>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Review decision">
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
                'rounded-md border p-3.5 text-left ring-1 ring-inset transition-colors',
                selected ? d.active : 'border-line bg-white text-ink-secondary ring-transparent hover:border-ink-subtle/50',
              )}
            >
              <span className="block text-[15px] font-semibold tracking-tight">{d.label}</span>
              <span className={cn('mt-0.5 block text-sm font-medium', selected ? '' : 'text-ink-muted')}>
                {d.hint}
              </span>
            </button>
          );
        })}
      </div>
      <label className={cn(studentLabelClass, 'mt-4 mb-0')} htmlFor="review-comment">
        Feedback to student {decision !== 'APPROVED' && <span className="text-red-600">(required)</span>}
      </label>
      <textarea
        id="review-comment"
        rows={4}
        maxLength={10000}
        value={comment}
        onChange={(e) => onCommentChange(e.target.value)}
        placeholder={
          decision === 'APPROVED'
            ? 'Optional note, e.g. Good balance of 18 credits — good luck this semester.'
            : 'Explain what to fix, e.g. Replace SE405 (missing prerequisite SE301) and resubmit.'
        }
        className={cn(studentTextareaClass(), 'mt-2')}
      />
    </div>
  );
}

export function StudyPlanReviewFooter({
  decision,
  comment,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  decision: StudyPlanDecision;
  comment: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const actionLabel =
    decision === 'APPROVED' ? 'approval' : decision === 'REJECTED' ? 'rejection' : 'revision request';
  return (
    <div className="flex flex-col gap-2.5 border-t border-line bg-surface-page p-6 sm:flex-row sm:justify-end sm:px-7">
      <button type="button" onClick={onClose} className={studentSecondaryButtonClass}>
        Cancel
      </button>
      <button
        type="button"
        onClick={onSubmit}
        disabled={isSubmitting || (decision !== 'APPROVED' && !comment.trim())}
        className={studentPrimaryButtonClass}
      >
        {isSubmitting ? 'Saving…' : `Confirm ${actionLabel}`}
      </button>
    </div>
  );
}
