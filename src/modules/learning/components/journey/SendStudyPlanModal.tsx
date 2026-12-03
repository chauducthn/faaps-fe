// Lets a student review the upcoming semesters of their roadmap and send them, with a note, to their advisor.

import { useMemo, useState } from 'react';
import { PaperPlaneTilt, SpinnerGap } from '@phosphor-icons/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiMessage } from '@/shared/lib/apiMessage';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { studentAcademicService, type CurriculumPlan } from '../../../academic/services/studentAcademicService';
import type { RoadmapSemester, StudyRoadmap } from '../../../ai/types/ai-student';
import { AdvisorCommentField } from './AdvisorCommentField';
import { SendStudyPlanSummary, summarizePlan } from './SendStudyPlanSummary';
import { SendStudyPlanTable } from './SendStudyPlanTable';
import { StudyPlanSubmissionsList } from './StudyPlanSubmissionsList';

export { planStatusMeta } from './StudyPlanSubmissionsList';

interface Props {
  open: boolean;
  onClose: () => void;
  roadmap: StudyRoadmap | null;
  plans: CurriculumPlan[];
}

/** Upcoming (planned or suggested) terms with courses; falls back to every dated term when none are upcoming. */
export function selectPlannedTerms(roadmap: StudyRoadmap | null): RoadmapSemester[] {
  const terms = (roadmap?.semesters ?? []).filter((t) => Boolean(t.semesterCode) && t.courses.length > 0);
  const upcoming = terms.filter((t) => t.status === 'PLANNED' || t.status === 'SUGGESTED');
  return upcoming.length > 0 ? upcoming : terms;
}

export function SendStudyPlanModal({ open, onClose, roadmap, plans }: Props) {
  const qc = useQueryClient();
  const [comment, setComment] = useState('');

  const plannedTerms = useMemo(() => selectPlannedTerms(roadmap), [roadmap]);
  const totals = useMemo(() => summarizePlan(plannedTerms), [plannedTerms]);
  const submittedPlans = useMemo(() => plans.filter((p) => p.header.status !== 'DRAFT'), [plans]);
  const hasPlan = plannedTerms.length > 0;
  const summaryLine = `${plannedTerms.length} semester${plannedTerms.length === 1 ? '' : 's'} · ${totals.courses} courses · ${totals.credits} credits`;

  const submitMutation = useMutation({
    mutationFn: () => {
      if (!hasPlan) throw new Error('Generate a study plan before sending it to your advisor.');
      return studentAcademicService.submitRoadmapPlan({
        planType: 'REGULAR',
        terms: plannedTerms.map((term) => ({
          semesterCode: term.semesterCode ?? '',
          courseIds: term.courses.map((c) => c.courseId),
        })),
        comment: comment.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Sent your study plan to your advisor', { description: summaryLine });
      setComment('');
      void qc.invalidateQueries({ queryKey: ['student', 'study-plans'] });
    },
    onError: (err) => toast.error(apiMessage(err)),
  });

  return (
    <Modal open={open} onClose={onClose} title="Send study plan to advisor" className="max-w-5xl">
      <ModalHeader
        icon={<PaperPlaneTilt aria-hidden />}
        title="Send study plan to advisor"
        description="Check the semesters and courses below, add a note, then send the plan for your advisor's approval."
        onClose={onClose}
      />

      <ModalBody className="max-h-[72vh] space-y-4 bg-surface-page">
        {hasPlan ? (
          <>
            <SendStudyPlanSummary terms={plannedTerms} totals={totals} />
            <SendStudyPlanTable terms={plannedTerms} />
            <AdvisorCommentField value={comment} onChange={setComment} />
          </>
        ) : (
          <div className="rounded-lg border border-dashed border-line bg-white p-6 text-center text-sm text-ink-muted">
            Generate or customize a roadmap with at least one upcoming semester before sending it to your advisor.
          </div>
        )}
        <StudyPlanSubmissionsList plans={submittedPlans} />
      </ModalBody>

      <ModalFooter start={hasPlan ? <span className="text-xs tabular-nums text-ink-muted">{summaryLine}</span> : undefined}>
        <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>
          Close
        </button>
        <button
          type="button"
          disabled={!hasPlan || submitMutation.isPending}
          onClick={() => submitMutation.mutate()}
          className={modalButtonClass('primary')}
        >
          {submitMutation.isPending
            ? <SpinnerGap className="size-4 animate-spin" aria-hidden />
            : <PaperPlaneTilt className="size-4" aria-hidden />}
          {submitMutation.isPending ? 'Sending...' : 'Send to advisor'}
        </button>
      </ModalFooter>
    </Modal>
  );
}
