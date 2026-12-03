// Displays previously submitted study plans with student comment and advisor feedback.

import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { CurriculumPlan } from '../../../academic/services/studentAcademicService';

const STATUS_META: Record<string, { label: string; tone: StatusPillTone }> = {
  DRAFT: { label: 'Draft', tone: 'neutral' },
  SUBMITTED: { label: 'Pending review', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'success' },
  NEEDS_REVISION: { label: 'Needs revision', tone: 'warning' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
};

export function planStatusMeta(status: string) {
  return STATUS_META[status] ?? { label: status, tone: 'neutral' as StatusPillTone };
}

export function StudyPlanSubmissionsList({ plans }: { plans: CurriculumPlan[] }) {
  if (plans.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
        Submissions &amp; advisor feedback ({plans.length})
      </p>
      <div className="space-y-2">
        {plans.map((plan) => {
          const meta = planStatusMeta(plan.header.status);
          return (
            <div key={plan.header.id} className="space-y-1.5 rounded-lg border border-line bg-white p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink-primary">
                  {plan.header.semesterCode} · v{plan.header.version} ({plan.courses.length} courses · {plan.header.totalCredits} cr)
                </span>
                <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
              </div>
              {plan.header.studentNotes && (
                <p className="whitespace-pre-wrap text-xs text-ink-secondary">
                  <span className="font-semibold text-ink-primary">Your comment: </span>
                  {plan.header.studentNotes}
                </p>
              )}
              {plan.header.reviewNotes ? (
                <p className="whitespace-pre-wrap rounded-md bg-surface-page px-3 py-2 text-xs text-ink-secondary">
                  <span className="font-semibold text-ink-primary">Advisor feedback: </span>
                  {plan.header.reviewNotes}
                </p>
              ) : (
                <p className="text-xs text-ink-muted">
                  {plan.header.status === 'SUBMITTED'
                    ? 'Waiting for advisor review.'
                    : 'No written comment from advisor.'}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
