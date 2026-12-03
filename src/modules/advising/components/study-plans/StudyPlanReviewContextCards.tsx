// Student comment and validation/advisor checklist cards for the right rail of StudyPlanReviewModal.

import { ChatText, ShieldWarning as ShieldAlert, Warning as TriangleAlert } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { AdvisorStudyPlanDetail } from '../../types/study-plan';
import { buildAdvisorChecks, groupPlanCoursesBySemester } from './groupPlanCourses';

export function StudyPlanReviewContextCards({
  detail,
  totalCreditsEarned,
}: {
  detail: AdvisorStudyPlanDetail;
  totalCreditsEarned: number;
}) {
  const { header, courses, issues } = detail.plan;
  const groups = groupPlanCoursesBySemester(courses);
  const checks = buildAdvisorChecks(
    groups,
    header.totalCredits,
    courses.map((c) => c.code),
    totalCreditsEarned,
  );

  return (
    <>
      {header.studentNotes && (
        <section className="rounded-lg border border-brand/25 bg-brand-soft/40 p-3.5">
          <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-ink">
            <ChatText className="size-3.5" aria-hidden /> Student comment
          </h3>
          <p className="mt-1.5 whitespace-pre-wrap text-xs font-medium leading-relaxed text-ink-primary">
            {header.studentNotes}
          </p>
        </section>
      )}

      {(issues.length > 0 || checks.length > 0) && (
        <section className="space-y-2.5 rounded-lg border border-line bg-white p-3.5 shadow-2xs">
          {issues.length > 0 && (
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                <TriangleAlert className="size-3.5 shrink-0 text-amber-600" aria-hidden />
                Validation warnings ({issues.length})
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs text-amber-900/90">
                {issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </div>
          )}

          {checks.length > 0 && (
            <div className={cn('space-y-1', issues.length > 0 && 'border-t border-line-soft pt-2.5')}>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-primary">
                <ShieldAlert className="size-3.5 shrink-0 text-brand" aria-hidden />
                Advisor checklist
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs text-ink-secondary">
                {checks.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </>
  );
}
