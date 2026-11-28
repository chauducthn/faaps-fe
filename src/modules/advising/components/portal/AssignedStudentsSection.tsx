// Assigned students overview section with academic term tooltips for AdvisorPortal.

import { Question as HelpCircle, Warning as TriangleAlert } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import {
  studentProgressFillClass,
  studentProgressTrackClass,
  studentTagClass,
} from '@/shared/components/learning/studentStyles';
import type { AcademicStatus, AdviseeStudent } from '../../types/advising';

const STATUS_STYLES: Record<AcademicStatus, { tone: StatusPillTone; dot: string; label: string }> = {
  ACTIVE: { tone: 'success', dot: 'bg-emerald-600', label: 'Active' },
  PROBATION: { tone: 'warning', dot: 'bg-amber-600', label: 'Probation' },
  SUSPENDED: { tone: 'danger', dot: 'bg-red-600', label: 'Suspended' },
  GRADUATED: { tone: 'neutral', dot: 'bg-ink-subtle', label: 'Graduated' },
  WITHDRAWN: { tone: 'neutral', dot: 'bg-ink-subtle', label: 'Withdrawn' },
  LEAVE_OF_ABSENCE: { tone: 'neutral', dot: 'bg-ink-subtle', label: 'On leave' },
};

function TermTip({ term, tip }: { term: string; tip: string }) {
  return (
    <span className="group relative inline-flex items-center">
      <span
        tabIndex={0}
        role="button"
        aria-label={`${term}: ${tip}`}
        className="inline-flex cursor-help items-center gap-0.5 rounded-sm px-0.5 text-ink-muted outline-none transition-colors hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/50"
      >
        <HelpCircle className="size-4" aria-hidden />
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-52 -translate-x-1/2 rounded-md border border-line bg-ink-primary px-3 py-2 text-left text-sm font-normal leading-relaxed text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        <span className="mb-0.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">{term}</span>
        {tip}
      </span>
    </span>
  );
}

function initialsOf(name: string | null | undefined) {
  return (name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

interface AssignedStudentsSectionProps {
  totalStudents: number;
  atRiskCount: number;
  topStudents: AdviseeStudent[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  /** Opens the Student 360 modal for a card. */
  onOpenStudent: (studentId: string) => void;
  requiredCreditsFor: (student: AdviseeStudent) => number | null | undefined;
  defaultRequiredCredits: number;
}

export function AssignedStudentsSection({
  totalStudents,
  atRiskCount,
  topStudents,
  isLoading,
  isError,
  onRetry,
  onOpenStudent,
  requiredCreditsFor,
  defaultRequiredCredits,
}: AssignedStudentsSectionProps) {
  return (
    <section className="rounded-lg border border-line bg-white p-6 shadow-2xs sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="flex items-center gap-1.5 text-lg font-semibold tracking-tight text-ink-primary">
            Assigned Students
            <TermTip
              term="Cohort"
              tip="Cohort = the intake/entry group of students (e.g. K17, K18). Students in the same cohort follow the same study programme."
            />
          </h2>
          <p className="mt-1.5 text-sm font-medium text-ink-muted">
            {totalStudents} students · {atRiskCount} need attention
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md bg-surface-page px-4 py-3.5 text-sm font-medium text-ink-secondary ring-1 ring-inset ring-line">
        <span className="font-semibold text-ink-primary">Academic terms:</span>
        <span className="inline-flex items-center gap-1">
          GPA
          <TermTip term="GPA" tip="Grade Point Average — cumulative average on a 10-point scale. >= 8 Excellent, 6.5–8 Good, 5–6.5 Average, < 5 At risk of probation." />
        </span>
        <span className="inline-flex items-center gap-1">
          Probation
          <TermTip term="Probation" tip="Academic warning — the student has a low GPA or outstanding credits, and should meet an advisor early to build an improvement plan." />
        </span>
        <span className="inline-flex items-center gap-1">
          OJT
          <TermTip term="OJT" tip="On-the-Job Training — the internship period at a company, usually in year 3. Students need enough credits and a minimum GPA." />
        </span>
        <span className="inline-flex items-center gap-1">
          Credits
          <TermTip term="Credits" tip="Accumulated credits / total credits required to graduate from the study programme. The bar under each card shows the completion percentage." />
        </span>
      </div>

      {atRiskCount > 0 && (
        <InlineAlert tone="warning" className="mt-5" role="status">
          <span className="flex items-start gap-2">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {atRiskCount} student{atRiskCount === 1 ? ' is' : 's are'} on probation/suspended — check in soon.
          </span>
        </InlineAlert>
      )}

      <div className="mt-6">
        {isLoading ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="flex items-center gap-3 rounded-lg border border-line p-5">
                <span className="size-12 shrink-0 animate-pulse rounded-lg bg-surface-page" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-surface-page" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-surface-page" />
                </div>
              </li>
            ))}
          </ul>
        ) : isError ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-4 text-sm font-medium text-red-800">
            Could not load students.{' '}
            <button type="button" onClick={onRetry} className="font-semibold underline">
              Retry
            </button>
          </div>
        ) : topStudents.length === 0 ? (
          <p className="rounded-md bg-surface-page px-4 py-8 text-center text-sm font-medium text-ink-muted">
            No students assigned yet.
          </p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {topStudents.map((s) => {
              const style = STATUS_STYLES[s.academicStatus] ?? STATUS_STYLES.ACTIVE;
              const requiredCredits = requiredCreditsFor(s) ?? defaultRequiredCredits;
              const pct = Math.min(100, Math.round((s.totalCreditsEarned / requiredCredits) * 100));
              const gpaColor =
                s.currentGpa === null
                  ? 'text-ink-muted'
                  : s.currentGpa >= 8
                    ? 'text-emerald-700'
                    : s.currentGpa >= 6.5
                      ? 'text-brand-ink'
                      : s.currentGpa >= 5
                        ? 'text-amber-700'
                        : 'text-red-700';
              return (
                <li key={s.id} className="rounded-lg border border-line bg-white p-5 transition-colors hover:border-ink-subtle/50">
                  <button
                    type="button"
                    onClick={() => onOpenStudent(s.id)}
                    className="flex w-full items-center gap-3 rounded-md p-1 text-left"
                  >
                    <span
                      aria-hidden
                      className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-brand text-sm font-semibold text-white shadow-2xs"
                    >
                      {initialsOf(s.fullName)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-ink-primary">{s.fullName ?? '—'}</span>
                      <span className="mt-0.5 block truncate text-sm font-medium text-ink-muted">
                        {s.studentCode} · {s.majorCode} · Sem {s.currentSemester}
                      </span>
                    </span>
                    <span className={cn('text-lg font-semibold tabular-nums', gpaColor)}>
                      {s.currentGpa != null ? s.currentGpa.toFixed(2) : '—'}
                    </span>
                  </button>
                  <div className="mt-3 flex items-center justify-between gap-2 px-1">
                    <StatusPill tone={style.tone} className="h-7 px-2.5 text-sm">
                      <span className={cn('size-1.5 rounded-full', style.dot)} aria-hidden />
                      {style.label}
                      {(s.academicStatus === 'PROBATION' || s.academicStatus === 'SUSPENDED') && (
                        <TermTip
                          term={style.label}
                          tip="The student is on academic probation or suspension — prioritise contacting them and building a support plan."
                        />
                      )}
                    </StatusPill>
                    <span className="text-sm font-medium tabular-nums text-ink-muted">
                      {s.totalCreditsEarned}/{requiredCredits} credits
                    </span>
                  </div>
                  <div
                    className={cn(studentProgressTrackClass, 'mx-1 mt-2.5')}
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Credits progress ${pct}%`}
                  >
                    <span className={cn(studentProgressFillClass, 'block')} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
