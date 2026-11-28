// Student snapshot and registration context cards for StudyPlanReviewModal.

import { CalendarBlank as CalendarDays, GraduationCap } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { AdvisorStudentDetail } from '../../services/advisorService';
import type { AdvisorStudyPlanDetail } from '../../types/study-plan';
import { formatStudyPlanStamp } from './StudyPlanListSection';

function creditLoadLabel(total: number): { label: string; tone: StatusPillTone } {
  if (total < 14) return { label: 'Light load', tone: 'neutral' };
  if (total <= 20) return { label: 'Normal load', tone: 'success' };
  return { label: 'Heavy load', tone: 'danger' };
}

export function StudyPlanReviewSummary({
  detail,
  studentDetail,
  studentDetailLoading,
}: {
  detail: AdvisorStudyPlanDetail;
  studentDetail: AdvisorStudentDetail | undefined;
  studentDetailLoading: boolean;
}) {
  const student = studentDetail?.profile ?? null;
  const progress = studentDetail?.progress ?? null;
  const gpaTone =
    student?.currentGpa == null
      ? 'text-ink-muted'
      : student.currentGpa >= 8
        ? 'text-emerald-700'
        : student.currentGpa >= 6.5
          ? 'text-ink-primary'
          : 'text-red-700';
  const load = creditLoadLabel(detail.plan.header.totalCredits);

  return (
    <>
      <div className="rounded-lg border border-line bg-surface-page p-4 sm:p-5">
        <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
          <GraduationCap className="size-4" aria-hidden /> Student snapshot
        </h3>
        {studentDetailLoading ? (
          <div className="mt-3 space-y-2">
            <div className="h-4 w-2/3 animate-pulse rounded bg-line" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-line" />
          </div>
        ) : student ? (
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span className="font-semibold text-ink-primary">{student.fullName}</span>
            <span className="font-mono text-xs text-ink-secondary">
              {student.studentCode} · {student.majorCode} · Sem {student.currentSemester}
            </span>
            <span className={cn('text-sm font-semibold tabular-nums', gpaTone)}>
              GPA {student.currentGpa != null ? student.currentGpa.toFixed(2) : '—'}
            </span>
            {progress && (
              <span className="font-medium tabular-nums text-ink-secondary">
                {student.totalCreditsEarned ?? 0}/{progress.requiredCredits} credits
              </span>
            )}
            <StatusPill tone="neutral">{student.academicStatus ?? 'ACTIVE'}</StatusPill>
          </div>
        ) : (
          <p className="mt-3 text-sm font-medium text-ink-muted">Student profile unavailable.</p>
        )}
        {progress && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line-soft">
            <span
              className="block h-full rounded-full bg-brand"
              style={{ width: `${Math.min(100, Math.round((progress.earnedCredits / progress.requiredCredits) * 100))}%` }}
            />
          </div>
        )}
      </div>

      <div className="rounded-lg border border-line bg-white p-4 sm:p-5">
        <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
          <CalendarDays className="size-4" aria-hidden /> Registration context
        </h3>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {[
            { label: 'Semester', value: detail.plan.header.semesterCode },
            {
              label: 'Version',
              value: `v${detail.plan.header.version}${detail.plan.header.previousPlanId ? ` (replaces ${detail.plan.header.previousPlanId})` : ' (first submission)'}`,
            },
            { label: 'Submitted', value: formatStudyPlanStamp(detail.plan.header.submittedAt) },
            { label: 'Plan type', value: detail.plan.header.planType },
          ].map((f) => (
            <div key={f.label} className="rounded-md bg-surface-page px-3.5 py-2.5 ring-1 ring-inset ring-line">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">{f.label}</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-ink-primary">{f.value}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-primary">
          <span className="tabular-nums">
            {detail.plan.header.totalCredits} credits · {detail.plan.courses.length} courses
          </span>
          <StatusPill tone={load.tone}>{load.label}</StatusPill>
        </p>
      </div>
    </>
  );
}
