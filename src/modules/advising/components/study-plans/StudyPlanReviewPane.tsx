// Right-column Review Info pane for AdvisorStudyPlans (student header, KPIs, context, courses, decision).

import { BookOpenText as BookOpenCheck } from '@phosphor-icons/react';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { AdvisorStudentDetail } from '../../services/advisorService';
import type { LookupCourse } from '../../types/academic-lookup';
import type { AdvisorStudyPlanDetail, StudyPlanDecision } from '../../types/study-plan';
import { formatStudyPlanStamp, initialsOf } from './groupPlanCourses';
import { StudyPlanDecisionForm, StudyPlanReviewFooter } from './StudyPlanDecisionForm';
import { StudyPlanReviewContextCards } from './StudyPlanReviewContextCards';
import { StudyPlanReviewCourses } from './StudyPlanReviewCourses';
import { StudyPlanReviewSummary } from './StudyPlanReviewSummary';

const PLAN_STATUS_META: Record<string, { label: string; tone: StatusPillTone }> = {
  SUBMITTED: { label: 'Pending review', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'success' },
  NEEDS_REVISION: { label: 'Needs revision', tone: 'warning' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
};

export interface StudyPlanReviewPaneProps {
  selectedId: string;
  detail: AdvisorStudyPlanDetail | undefined;
  detailLoading: boolean;
  detailError: boolean;
  onRetryDetail: () => void;
  studentDetail: AdvisorStudentDetail | undefined;
  studentDetailLoading: boolean;
  courseByCode: Map<string, LookupCourse>;
  passedByCode: Map<string, number | null>;
  decision: StudyPlanDecision;
  comment: string;
  errorMessage?: string;
  isSubmitting: boolean;
  onDecisionChange: (decision: StudyPlanDecision) => void;
  onCommentChange: (comment: string) => void;
  onResetDraft: () => void;
  onSubmit: () => void;
}

export function StudyPlanReviewPane({
  selectedId,
  detail,
  detailLoading,
  detailError,
  onRetryDetail,
  studentDetail,
  studentDetailLoading,
  courseByCode,
  passedByCode,
  decision,
  comment,
  errorMessage,
  isSubmitting,
  onDecisionChange,
  onCommentChange,
  onResetDraft,
  onSubmit,
}: StudyPlanReviewPaneProps) {
  if (!selectedId) {
    return (
      <section
        aria-label="Study plan review info"
        className="flex min-h-[24rem] flex-col items-center justify-center rounded-lg border border-line bg-white p-8 text-center shadow-2xs lg:min-h-0"
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-surface-page text-ink-subtle ring-1 ring-inset ring-line">
          <BookOpenCheck className="size-5" aria-hidden />
        </span>
        <h2 className="mt-3 text-sm font-semibold text-ink-primary">No study plan selected</h2>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
          Choose a request from the queue on the left, or switch status tabs to inspect reviewed study plans.
        </p>
      </section>
    );
  }

  const statusMeta = detail
    ? (PLAN_STATUS_META[detail.plan.header.status] ?? {
        label: detail.plan.header.status,
        tone: 'neutral' as StatusPillTone,
      })
    : null;
  const profile = studentDetail?.profile;
  const subtitle = detail
    ? [profile?.majorName || profile?.majorCode, `Submitted ${formatStudyPlanStamp(detail.plan.header.submittedAt)}`]
        .filter(Boolean)
        .join(' · ')
    : 'Loading plan details...';

  return (
    <section
      aria-label="Study plan review info"
      className="flex min-h-[24rem] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs lg:min-h-0"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-line-soft px-4 py-3">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand ring-1 ring-inset ring-brand/20"
        >
          {detail ? initialsOf(detail.studentName) : '–'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-sm font-semibold tracking-tight text-ink-primary">
              {detail ? (detail.studentName ?? 'Student') : 'Review Info'}
            </h2>
            {detail?.studentCode && (
              <span className="rounded-sm bg-surface-page px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary ring-1 ring-inset ring-line">
                {detail.studentCode}
              </span>
            )}
            {statusMeta && <StatusPill tone={statusMeta.tone}>{statusMeta.label}</StatusPill>}
            {detail && (
              <span className="rounded-sm bg-surface-page px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-muted ring-1 ring-inset ring-line">
                v{detail.plan.header.version}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-muted">{subtitle}</p>
        </div>
      </header>

      {detailLoading ? (
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto bg-surface-page/50 p-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-white" />
            ))}
          </div>
          <div className="h-56 animate-pulse rounded-lg bg-white" />
          <div className="h-44 animate-pulse rounded-lg bg-white" />
        </div>
      ) : detailError || !detail ? (
        <div className="p-4">
          <InlineAlert tone="error" role="alert">
            Could not load this study plan.{' '}
            <button type="button" onClick={onRetryDetail} className="font-semibold underline">
              Retry
            </button>
          </InlineAlert>
        </div>
      ) : (
        <>
          <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain bg-surface-page/50 p-4">
            <StudyPlanReviewSummary
              detail={detail}
              studentDetail={studentDetail}
              studentDetailLoading={studentDetailLoading}
            />
            <StudyPlanReviewContextCards detail={detail} totalCreditsEarned={profile?.totalCreditsEarned ?? 0} />
            <StudyPlanReviewCourses
              key={detail.plan.header.id}
              detail={detail}
              courseByCode={courseByCode}
              passedByCode={passedByCode}
            />
            <StudyPlanDecisionForm
              detail={detail}
              decision={decision}
              comment={comment}
              onDecisionChange={onDecisionChange}
              onCommentChange={onCommentChange}
            />
          </div>

          <StudyPlanReviewFooter
            status={detail.plan.header.status}
            decision={decision}
            comment={comment}
            errorMessage={errorMessage}
            isSubmitting={isSubmitting}
            onReset={onResetDraft}
            onSubmit={onSubmit}
          />
        </>
      )}
    </section>
  );
}
