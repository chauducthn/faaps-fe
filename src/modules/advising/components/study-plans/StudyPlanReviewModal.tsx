// Review modal for AdvisorStudyPlans showing student snapshot, courses, and decision form.

import { Modal } from '../../../../shared/components/ui/Modal';
import { ModalBody, ModalHeader } from '../../../../shared/components/ui/ModalParts';
import type { AdvisorStudentDetail } from '../../services/advisorService';
import type { LookupCourse } from '../../types/academic-lookup';
import type { AdvisorStudyPlanDetail, StudyPlanDecision } from '../../types/study-plan';
import { initialsOf } from './StudyPlanListSection';
import { StudyPlanReviewCourses } from './StudyPlanReviewCourses';
import { StudyPlanDecisionForm, StudyPlanReviewFooter } from './StudyPlanDecisionForm';
import { StudyPlanReviewSummary } from './StudyPlanReviewSummary';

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
  return (
    <Modal open={open} onClose={onClose} title="Study plan review" className="max-w-3xl">
      <ModalHeader
        title={detail ? `${detail.studentName} · ${detail.plan.header.semesterCode}` : 'Study plan review'}
        description={
          detail
            ? `${detail.studentCode} · v${detail.plan.header.version} · ${detail.plan.header.totalCredits} credits`
            : 'Loading plan details...'
        }
        media={
          <span
            aria-hidden
            className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-brand text-sm font-semibold text-white shadow-2xs"
          >
            {detail ? initialsOf(detail.studentName) : '–'}
          </span>
        }
        onClose={onClose}
      />

      <ModalBody className="max-h-[62vh]">
        {detailLoading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-md bg-surface-page" />
            ))}
          </div>
        ) : detailError || !detail ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-4 text-sm font-medium text-red-800">
            Could not load this study plan.{' '}
            <button type="button" onClick={onRetryDetail} className="font-semibold underline">
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <StudyPlanReviewSummary
              detail={detail}
              studentDetail={studentDetail}
              studentDetailLoading={studentDetailLoading}
            />

            <StudyPlanReviewCourses
              detail={detail}
              courseByCode={courseByCode}
              passedByCode={passedByCode}
              totalCreditsEarned={studentDetail?.profile?.totalCreditsEarned ?? 0}
            />

            {detail.plan.header.reviewNotes && (
              <p className="rounded-md bg-surface-page px-4 py-3.5 text-sm font-medium leading-relaxed text-ink-secondary ring-1 ring-inset ring-line">
                <span className="font-semibold text-ink-primary">Previous feedback: </span>
                {detail.plan.header.reviewNotes}
              </p>
            )}

            <StudyPlanDecisionForm
              status={detail.plan.header.status}
              decision={decision}
              comment={comment}
              onDecisionChange={onDecisionChange}
              onCommentChange={onCommentChange}
            />
          </div>
        )}
      </ModalBody>

      {detail?.plan.header.status === 'SUBMITTED' && (
        <StudyPlanReviewFooter
          decision={decision}
          comment={comment}
          isSubmitting={isSubmitting}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </Modal>
  );
}
