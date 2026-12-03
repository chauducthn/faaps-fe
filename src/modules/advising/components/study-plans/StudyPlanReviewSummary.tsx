// Compact 4-tile KPI summary strip for StudyPlanReviewModal.

import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { AdvisorStudentDetail } from '../../services/advisorService';
import type { AdvisorStudyPlanDetail } from '../../types/study-plan';
import { groupPlanCoursesBySemester } from './groupPlanCourses';

function creditLoadLabel(total: number): { label: string; tone: StatusPillTone } {
  if (total < 14) return { label: 'Light', tone: 'neutral' };
  if (total <= 20) return { label: 'Normal', tone: 'success' };
  return { label: 'Heavy', tone: 'danger' };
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
  const gpa = student?.currentGpa ?? null;
  const gpaTone =
    gpa == null ? 'text-ink-muted' : gpa >= 8 ? 'text-emerald-700' : gpa >= 6.5 ? 'text-ink-primary' : 'text-red-700';

  const groups = groupPlanCoursesBySemester(detail.plan.courses);
  const multiTerm = groups.length > 1;
  const timelineValue = multiTerm
    ? `${groups[0].semesterCode} – ${groups[groups.length - 1].semesterCode}`
    : detail.plan.header.semesterCode;
  const timelineMeta = multiTerm
    ? `${groups.length} terms · v${detail.plan.header.version}`
    : `${detail.plan.header.planType} · v${detail.plan.header.version}`;
  const load = multiTerm
    ? { label: `${groups.length} terms`, tone: 'neutral' as StatusPillTone }
    : creditLoadLabel(detail.plan.header.totalCredits);

  const earned = student?.totalCreditsEarned ?? progress?.earnedCredits ?? 0;
  const required = progress?.requiredCredits ?? 0;
  const pct = required > 0 ? Math.min(100, Math.round((earned / required) * 100)) : 0;

  return (
    <dl className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-4">
      <div className="rounded-lg border border-line bg-white px-3.5 py-2.5 shadow-2xs">
        <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Current GPA</dt>
        {studentDetailLoading ? (
          <dd className="mt-1.5 h-5 w-16 animate-pulse rounded bg-line-soft" />
        ) : (
          <>
            <dd className={cn('mt-0.5 text-base font-semibold tabular-nums tracking-tight', gpaTone)}>
              {gpa != null ? gpa.toFixed(2) : '—'}
            </dd>
            <dd className="truncate text-[11px] text-ink-muted">
              {student ? `${student.majorCode || '—'} · Sem ${student.currentSemester}` : 'Profile unavailable'}
            </dd>
          </>
        )}
      </div>

      <div className="rounded-lg border border-line bg-white px-3.5 py-2.5 shadow-2xs">
        <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Credits earned</dt>
        {studentDetailLoading ? (
          <dd className="mt-1.5 h-5 w-20 animate-pulse rounded bg-line-soft" />
        ) : (
          <>
            <dd className="mt-0.5 text-base font-semibold tabular-nums tracking-tight text-ink-primary">
              {required > 0 ? `${earned}/${required}` : earned}
            </dd>
            <dd className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line-soft">
              <span className="block h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
            </dd>
          </>
        )}
      </div>

      <div className="rounded-lg border border-line bg-white px-3.5 py-2.5 shadow-2xs">
        <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Planned load</dt>
        <dd className="mt-0.5 flex items-center gap-1.5 text-base font-semibold tabular-nums tracking-tight text-ink-primary">
          <span>{detail.plan.header.totalCredits} cr</span>
          <StatusPill tone={load.tone}>{load.label}</StatusPill>
        </dd>
        <dd className="truncate text-[11px] tabular-nums text-ink-muted">
          {detail.plan.courses.length} {detail.plan.courses.length === 1 ? 'course' : 'courses'} requested
        </dd>
      </div>

      <div className="rounded-lg border border-line bg-white px-3.5 py-2.5 shadow-2xs">
        <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Timeline</dt>
        <dd className="mt-0.5 truncate font-mono text-sm font-semibold tracking-tight text-ink-primary">
          {timelineValue}
        </dd>
        <dd className="truncate text-[11px] text-ink-muted">{timelineMeta}</dd>
      </div>
    </dl>
  );
}
