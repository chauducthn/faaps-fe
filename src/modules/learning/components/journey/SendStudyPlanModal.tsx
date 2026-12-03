// Modal allowing students to send their entire planned study roadmap and a comment to their advisor.

import { useMemo, useState } from 'react';
import { PaperPlaneTilt, SpinnerGap } from '@phosphor-icons/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiMessage } from '@/shared/lib/apiMessage';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { studentAcademicService, type CurriculumPlan } from '../../../academic/services/studentAcademicService';
import type { StudyRoadmap } from '../../../ai/types/ai-student';
import { StudyPlanSubmissionsList } from './StudyPlanSubmissionsList';

export { planStatusMeta } from './StudyPlanSubmissionsList';

interface Props {
  open: boolean;
  onClose: () => void;
  roadmap: StudyRoadmap | null;
  plans: CurriculumPlan[];
}

export function SendStudyPlanModal({ open, onClose, roadmap, plans }: Props) {
  const qc = useQueryClient();
  const [comment, setComment] = useState('');

  const plannedTerms = useMemo(() => {
    const terms = (roadmap?.semesters ?? []).filter((t) => Boolean(t.semesterCode) && t.courses.length > 0);
    const upcoming = terms.filter((t) => t.status === 'PLANNED' || t.status === 'SUGGESTED');
    return upcoming.length > 0 ? upcoming : terms;
  }, [roadmap]);

  const totalCourses = useMemo(
    () => plannedTerms.reduce((sum, term) => sum + term.courses.length, 0),
    [plannedTerms],
  );
  const totalCredits = useMemo(
    () => plannedTerms.reduce((sum, term) => sum + term.totalCredits, 0),
    [plannedTerms],
  );
  const submittedPlans = useMemo(() => plans.filter((p) => p.header.status !== 'DRAFT'), [plans]);

  const submitMutation = useMutation({
    mutationFn: () => {
      if (plannedTerms.length === 0) throw new Error('Generate a study plan before sending it to your advisor.');
      return studentAcademicService.submitRoadmapPlan({
        planType: 'REGULAR',
        terms: plannedTerms.map((term) => ({
          semesterCode: term.semesterCode!,
          courseIds: term.courses.map((c) => c.courseId),
        })),
        comment: comment.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Sent your study plan to your advisor', {
        description: `${plannedTerms.length} semester${plannedTerms.length === 1 ? '' : 's'} · ${totalCourses} courses · ${totalCredits} credits`,
      });
      setComment('');
      void qc.invalidateQueries({ queryKey: ['student', 'study-plans'] });
    },
    onError: (err) => toast.error(apiMessage(err)),
  });

  return (
    <Modal open={open} onClose={onClose} title="Send study plan to advisor" className="max-w-xl">
      <ModalHeader
        icon={<PaperPlaneTilt aria-hidden />}
        title="Send study plan to advisor"
        description="Submit your full Study Journey plan along with any notes or questions for advisor review."
        onClose={onClose}
      />

      <ModalBody className="max-h-[64vh] space-y-4 bg-surface-page">
        {plannedTerms.length === 0 ? (
          <div className="rounded-lg border border-line bg-white p-4 text-xs text-ink-muted">
            Generate or customize a roadmap with at least one upcoming semester before sending it to your advisor.
          </div>
        ) : (
          <div className="space-y-3 rounded-lg border border-line bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                Full study plan ({plannedTerms.length} semester{plannedTerms.length === 1 ? '' : 's'})
              </p>
              <span className="text-xs font-medium tabular-nums text-ink-secondary">
                {totalCourses} courses · {totalCredits} credits
              </span>
            </div>

            <div className="max-h-52 space-y-2.5 overflow-y-auto pr-1">
              {plannedTerms.map((term) => (
                <div
                  key={term.semesterCode}
                  className="space-y-1.5 rounded-md border border-line bg-surface-page/60 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-primary">{term.semesterCode}</span>
                    <span className="text-[11px] tabular-nums text-ink-muted">
                      {term.courses.length} courses · {term.totalCredits} cr
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {term.courses.map((c) => (
                      <span
                        key={c.courseId}
                        title={c.courseName}
                        className="inline-flex items-center gap-1 rounded-sm bg-white px-2 py-0.5 font-mono text-xs font-medium text-ink-primary ring-1 ring-inset ring-line"
                      >
                        {c.courseCode}
                        <span className="text-[10px] text-ink-subtle">{c.credits}cr</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <label className="flex flex-col gap-1.5 pt-1 text-xs font-medium text-ink-secondary">
              <div className="flex items-center justify-between">
                <span>Comment for advisor (optional)</span>
                <span className="text-[11px] tabular-nums text-ink-subtle">{comment.length}/2000</span>
              </div>
              <textarea
                rows={3}
                maxLength={2000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your goals, workload preferences, or questions about specific courses..."
                className="w-full resize-none rounded-md border border-line bg-white px-3 py-2 text-sm text-ink-primary placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              />
            </label>
          </div>
        )}

        <StudyPlanSubmissionsList plans={submittedPlans} />
      </ModalBody>

      <ModalFooter>
        <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>
          Close
        </button>
        <button
          type="button"
          disabled={plannedTerms.length === 0 || submitMutation.isPending}
          onClick={() => submitMutation.mutate()}
          className={modalButtonClass('primary')}
        >
          {submitMutation.isPending ? (
            <SpinnerGap className="size-4 animate-spin" aria-hidden />
          ) : (
            <PaperPlaneTilt className="size-4" aria-hidden />
          )}
          {submitMutation.isPending ? 'Sending...' : 'Send to advisor'}
        </button>
      </ModalFooter>
    </Modal>
  );
}
