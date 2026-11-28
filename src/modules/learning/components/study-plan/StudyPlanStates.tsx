// Loading, error, validation banner states, and XLSX export helper for StudentStudyPlan.

import { WarningCircle as CircleAlert, ShieldWarning as ShieldAlert, ShieldCheck } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { BOARD_POOL, type BoardData, type BoardIssue } from '../../services/studentStudyPlanService';
import { buildStudyPlanXlsx, downloadBlob, type XlsxRow } from '../../utils/studyPlanXlsx';
import type { ViewItem } from './types';

export function exportStudyPlanBoard(
  data: BoardData | undefined,
  items: ViewItem[],
  issueIds: Set<string>,
  totalCredits: number,
) {
  if (!data || items.length === 0) {
    toast.error('Nothing to export', { description: 'Your curriculum has no courses to export yet.' });
    return;
  }
  const rows: XlsxRow[] = [
    ['Semester', 'Course Code', 'Course Name', 'Credits', 'Prerequisites', 'Status'],
    ...[...items]
      .sort((a, b) => a.semesterNumber - b.semesterNumber || a.code.localeCompare(b.code))
      .map((c): XlsxRow => [
        c.semesterNumber === BOARD_POOL ? 'Course Pool (unplaced)' : `Semester ${c.semesterNumber}`,
        c.code,
        c.name,
        c.credits,
        c.prerequisites.length > 0 ? c.prerequisites.map((p) => p.code).join(', ') : 'None',
        issueIds.has(c.courseId) ? 'PREREQUISITE ISSUE' : c.semesterNumber === BOARD_POOL ? 'Unplaced' : 'Planned',
      ]),
    [],
    ['Total planned credits', totalCredits, '', '', '', ''],
    ['Curriculum', `${data.majorCode} — ${data.curriculumName}`, '', '', '', ''],
  ];
  const stamp = new Date().toISOString().slice(0, 10);
  downloadBlob(buildStudyPlanXlsx(rows), `study-plan-${data.majorCode.toLowerCase()}-${stamp}.xlsx`);
  toast.success('Study plan exported', { description: `${items.length} courses exported to XLSX.` });
}

export function StudyPlanValidationBanner({
  issues,
  validated,
}: {
  issues: BoardIssue[];
  validated: boolean;
}) {
  return (
    <>
      {issues.length > 0 && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3.5">
          <p className="flex items-center gap-2 text-sm font-semibold text-red-900">
            <ShieldAlert className="size-4 shrink-0" aria-hidden />
            Prerequisite check failed — saving is blocked ({issues.length})
          </p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm font-medium leading-relaxed text-red-900">
            {issues.map((issue) => (
              <li key={issue.courseId}>{issue.message}</li>
            ))}
          </ul>
        </div>
      )}
      {validated && issues.length === 0 && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900"
        >
          <ShieldCheck className="size-4 shrink-0" aria-hidden />
          Plan is valid — every prerequisite is satisfied in an earlier semester. You can save now.
        </p>
      )}
    </>
  );
}

export function StudyPlanErrorState({
  hasNoErrorDetail,
  onRetry,
}: {
  hasNoErrorDetail: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-20 text-center">
      <span className="flex size-12 items-center justify-center rounded-md bg-red-50 text-red-500">
        <CircleAlert className="size-6" aria-hidden />
      </span>
      <div>
        <p className="text-sm font-semibold tracking-tight text-ink-primary">Could not load your study plan</p>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
          {hasNoErrorDetail
            ? 'Your academic curriculum has not been assigned yet. The board appears after assignment.'
            : 'The board failed to load. Check your connection and retry.'}
        </p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-9 items-center rounded-md bg-brand px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover"
      >
        Retry loading
      </button>
    </div>
  );
}

export function StudyPlanBoardSkeleton() {
  return (
    <div className="w-full space-y-5" aria-label="Loading study plan">
      <div className="rounded-lg bg-brand px-6 py-6">
        <div className="h-7 w-56 animate-pulse rounded-sm bg-white/30" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded-sm bg-white/20" />
      </div>
      <div className="h-16 animate-pulse rounded-lg bg-white shadow-2xs" />
      <div className="flex gap-4 overflow-hidden" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="w-[280px] shrink-0 space-y-2.5 rounded-lg border border-line bg-white p-3">
            <div
              className="h-8 animate-pulse rounded-sm bg-brand-soft"
              style={{ animationDelay: `${i * 70}ms` }}
            />
            {[0, 1, 2].map((j) => (
              <div
                key={j}
                className="h-20 animate-pulse rounded-md bg-line-soft"
                style={{ animationDelay: `${(i * 3 + j) * 60}ms` }}
              />
            ))}
          </div>
        ))}
      </div>
      <p className="text-center text-[11px] font-medium text-ink-subtle">Loading your study plan...</p>
    </div>
  );
}
