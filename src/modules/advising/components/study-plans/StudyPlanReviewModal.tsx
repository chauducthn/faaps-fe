// Contained 2-column Study Plan Review modal aligned with Student360Modal design language.

import { Modal } from '../../../../shared/components/ui/Modal';
import { ModalHeader } from '../../../../shared/components/ui/ModalParts';
import { StatusPill, type StatusPillTone } from '../../../../shared/components/ui/StatusPill';
import type { AdvisorStudentDetail } from '../../services/advisorService';
import type { LookupCourse } from '../../types/academic-lookup';
import type { AdvisorStudyPlanDetail, StudyPlanDecision } from '../../types/study-plan';
import { formatStudyPlanStamp, initialsOf } from './StudyPlanListSection';
import { StudyPlanDecisionForm, StudyPlanReviewFooter } from './StudyPlanDecisionForm';
import { StudyPlanReviewCourses } from './StudyPlanReviewCourses';
import { StudyPlanReviewSummary } from './StudyPlanReviewSummary';

const PLAN_STATUS_META: Record<string, { label: string; tone: StatusPillTone }> = {
  SUBMITTED: { label: 'Pending review', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'success' },
  NEEDS_REVISION: { label: 'Needs revision', tone: 'warning' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
};

interface StudyPlanReviewModalProps {
  open: boolean;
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
  isSubmitting: boolean;
  onDecisionChange: (decision: StudyPlanDecision) => void;
  onCommentChange: (comment: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function StudyPlanReviewModal({
  open,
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
  isSubmitting,
  onDecisionChange,
  onCommentChange,
  onSubmit,
  onClose,
}: StudyPlanReviewModalProps) {
  const statusMeta = detail
    ? (PLAN_STATUS_META[detail.plan.header.status] ?? { label: detail.plan.header.status, tone: 'neutral' as StatusPillTone })
    : null;
  const profile = studentDetail?.profile;
  const subtitle = detail
    ? [
        profile?.majorName || profile?.majorCode,
        `Submitted ${formatStudyPlanStamp(detail.plan.header.submittedAt)}`,
      ]
        .filter(Boolean)
        .join(' · ')
    : 'Loading plan details...';

  return (
    <Modal open={open} onClose={onClose} title="Study plan review" className="h-[min(86vh,760px)] max-w-5xl">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <ModalHeader
          media={
            <span
              aria-hidden
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand ring-1 ring-inset ring-brand/20"
            >
              {detail ? initialsOf(detail.studentName) : '–'}
            </span>
          }
          title={
            detail ? (
              <span className="flex flex-wrap items-center gap-2">
                <span className="truncate">{detail.studentName ?? 'Student'}</span>
                {detail.studentCode && (
                  <span className="rounded-sm bg-surface-page px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary ring-1 ring-inset ring-line">
                    {detail.studentCode}
                  </span>
                )}
                {statusMeta && <StatusPill tone={statusMeta.tone}>{statusMeta.label}</StatusPill>}
                <span className="rounded-sm bg-surface-page px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-muted ring-1 ring-inset ring-line">
                  v{detail.plan.header.version}
                </span>
              </span>
            ) : (
              'Study plan review'
            )
          }
          description={subtitle}
          onClose={onClose}
        />

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface-page p-4">
          {detailLoading ? (
            <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-16 animate-pulse rounded-lg bg-white" />
                  ))}
                </div>
                <div className="h-72 animate-pulse rounded-lg bg-white" />
              </div>
              <div className="h-80 animate-pulse rounded-lg bg-white" />
            </div>
          ) : detailError || !detail ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-4 text-sm font-medium text-red-800">
              Could not load this study plan.{' '}
              <button type="button" onClick={onRetryDetail} className="font-semibold underline">
                Retry
              </button>
            </div>
          ) : (
            <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
              <div className="flex min-h-0 flex-col gap-3 lg:overflow-hidden">
                <StudyPlanReviewSummary
                  detail={detail}
                  studentDetail={studentDetail}
                  studentDetailLoading={studentDetailLoading}
                />
                <StudyPlanReviewCourses
                  detail={detail}
                  courseByCode={courseByCode}
                  passedByCode={passedByCode}
                />
              </div>

              <div className="min-h-0 lg:overflow-y-auto lg:pr-0.5">
                <StudyPlanDecisionForm
                  detail={detail}
                  totalCreditsEarned={profile?.totalCreditsEarned ?? 0}
                  decision={decision}
                  comment={comment}
                  onDecisionChange={onDecisionChange}
                  onCommentChange={onCommentChange}
                />
              </div>
            </div>
          )}
        </div>

        <StudyPlanReviewFooter
          status={detail?.plan.header.status}
          decision={decision}
          comment={comment}
          isSubmitting={isSubmitting}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      </div>
    </Modal>
  );
}
