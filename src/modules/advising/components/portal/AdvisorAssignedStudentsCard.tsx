// Compact scrollable Assigned Students card for the 100vh Advisor Overview.

import { Link } from 'react-router';
import { ArrowRight } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { AcademicStatus, AdviseeStudent } from '../../types/advising';

const STATUS_TONE: Record<AcademicStatus, StatusPillTone> = {
  ACTIVE: 'success',
  PROBATION: 'warning',
  SUSPENDED: 'danger',
  GRADUATED: 'neutral',
  WITHDRAWN: 'neutral',
  LEAVE_OF_ABSENCE: 'neutral',
};

interface Props {
  students: AdviseeStudent[];
  totalStudents: number;
  atRiskCount: number;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onOpenStudent: (studentId: string) => void | Promise<void>;
  requiredCreditsFor: (student: AdviseeStudent) => number | null | undefined;
  defaultRequiredCredits: number;
  className?: string;
}

export function AdvisorAssignedStudentsCard({
  students,
  totalStudents,
  atRiskCount,
  isLoading,
  isError,
  onRetry,
  onOpenStudent,
  requiredCreditsFor,
  defaultRequiredCredits,
  className,
}: Props) {
  return (
    <section
      className={cn(
        'flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs',
        className,
      )}
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Assigned Students</h2>
          <p className="text-[11px] text-ink-muted tabular-nums">
            {totalStudents} students · {atRiskCount} need attention
          </p>
        </div>
        <Link to="/advisor/outreach" className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline">
          Manage <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-2 p-4" aria-hidden>
            {[0, 1, 2].map((i) => <div key={i} className="h-10 animate-pulse rounded-md bg-line-soft" />)}
          </div>
        ) : isError ? (
          <div className="p-4 text-xs text-red-700">
            Unable to load students.{' '}
            <button type="button" onClick={onRetry} className="font-semibold underline">Retry</button>
          </div>
        ) : students.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-ink-muted">No assigned students yet.</p>
        ) : (
          <ul className="divide-y divide-line-soft">
            {students.slice(0, 15).map((student) => {
              const reqCredits = requiredCreditsFor(student) ?? defaultRequiredCredits;
              return (
                <li key={student.id}>
                  <button
                    type="button"
                    onClick={() => void onOpenStudent(student.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface-hover"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-ink-primary">{student.fullName ?? student.studentCode}</p>
                      <p className="truncate font-mono text-[11px] text-ink-subtle">
                        {student.studentCode}
                        {student.majorCode ? ` · ${student.majorCode}` : ''}
                        {` · Sem ${student.currentSemester}`}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-right text-xs tabular-nums text-ink-secondary">
                        <span className="font-semibold text-ink-primary">
                          {student.currentGpa != null ? student.currentGpa.toFixed(2) : '—'}
                        </span>
                        <span className="block text-[10px] text-ink-subtle">
                          {student.totalCreditsEarned}/{reqCredits} cr
                        </span>
                      </span>
                      <StatusPill tone={STATUS_TONE[student.academicStatus] ?? 'neutral'}>
                        {student.academicStatus.replaceAll('_', ' ')}
                      </StatusPill>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
