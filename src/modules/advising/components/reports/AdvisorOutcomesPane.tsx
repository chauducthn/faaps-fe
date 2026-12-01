// Contained 100vh Student Outcomes table (search + outcome filter + timeline modal) for Advisor Reports.

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { GraduationCap, MagnifyingGlass } from '@phosphor-icons/react';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalHeader } from '@/shared/components/ui/ModalParts';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import { TableBody, TableCell, TableHead, TableShell } from '@/shared/components/common/table/TablePrimitives';
import { advisingAnalyticsService, type StudentOutcome } from '../../services/advisingAnalyticsService';

const formatLabel = (value: string) => value.replaceAll('_', ' ').toLowerCase();
const formatNum = (value: number | null | undefined, digits = 2) => (value == null ? '—' : value.toFixed(digits));

const OUTCOME_TONE = {
  IMPROVED: 'success',
  STABLE: 'neutral',
  DECLINED: 'danger',
  INSUFFICIENT_DATA: 'warning',
} as const;

export function AdvisorOutcomesPane({ semesterId }: { semesterId: string }) {
  const outcomes = useQuery({
    queryKey: ['advisor', 'student-outcomes', semesterId],
    queryFn: () => advisingAnalyticsService.outcomes(semesterId || undefined),
  });
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [student, setStudent] = useState<StudentOutcome | null>(null);
  const timeline = useQuery({
    queryKey: ['advisor', 'student-outcome-timeline', student?.studentId],
    queryFn: () => advisingAnalyticsService.timeline(student!.studentId),
    enabled: !!student,
  });

  const keyword = search.trim().toLowerCase();
  const rows = (outcomes.data ?? []).filter((row) => {
    if (filter !== 'ALL' && row.outcomeLabel !== filter) return false;
    if (!keyword) return true;
    return (
      row.studentName.toLowerCase().includes(keyword) ||
      (row.studentCode ?? '').toLowerCase().includes(keyword)
    );
  });

  return (
    <section className="flex min-h-[18rem] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs xl:min-h-0">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Student outcomes</h2>
          <span
            className={
              'rounded-sm bg-surface-page px-1.5 py-0.5 text-[11px] font-semibold ' +
              'tabular-nums text-ink-muted ring-1 ring-inset ring-line'
            }
          >
            {rows.length}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <MagnifyingGlass
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle"
              aria-hidden
            />
            <input
              type="search"
              aria-label="Search student outcomes"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search student..."
              className={
                'h-8 w-44 rounded-md border border-line bg-white pl-8 pr-2.5 text-xs text-ink-primary ' +
                'placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15'
              }
            />
          </label>
          <select
            aria-label="Filter student outcomes"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className={
              'h-8 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-ink-primary ' +
              'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15'
            }
          >
            <option value="ALL">All outcomes</option>
            {(['IMPROVED', 'STABLE', 'DECLINED', 'INSUFFICIENT_DATA'] as const).map((value) => (
              <option key={value} value={value}>
                {formatLabel(value)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {outcomes.isError ? (
        <div className="p-4">
          <InlineAlert tone="error" role="alert">
            Could not load student outcomes.
          </InlineAlert>
        </div>
      ) : (
        <TableShell stickyHeader className="min-h-0 flex-1 overflow-auto overscroll-contain bg-white">
          <thead>
            <tr>
              <TableHead>Student</TableHead>
              <TableHead>Sessions</TableHead>
              <TableHead>GPA S → S+1</TableHead>
              <TableHead>Standing</TableHead>
              <TableHead>Failed Δ</TableHead>
              <TableHead>Warnings Δ</TableHead>
              <TableHead>Outcome</TableHead>
            </tr>
          </thead>
          <TableBody>
            {outcomes.isLoading ? (
              <tr>
                <TableCell colSpan={7} className="py-10 text-center text-xs text-ink-muted">
                  Loading outcomes…
                </TableCell>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <TableCell colSpan={7} className="py-10 text-center text-xs text-ink-muted">
                  No outcomes for this selection.
                </TableCell>
              </tr>
            ) : (
              rows.map((row) => {
                const tone = OUTCOME_TONE[row.outcomeLabel as keyof typeof OUTCOME_TONE] ?? 'neutral';
                return (
                  <tr key={`${row.studentId}-${row.semesterId ?? ''}`} className="hover:bg-surface-hover">
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => setStudent(row)}
                        className="text-left font-semibold text-brand-ink hover:underline"
                      >
                        {row.studentName}
                      </button>
                      <span className="block font-mono text-[11px] text-ink-muted">{row.studentCode}</span>
                    </TableCell>
                    <TableCell className="tabular-nums">{row.sessionCount}</TableCell>
                    <TableCell className="tabular-nums">
                      {formatNum(row.semesterGpa)} → {formatNum(row.nextSemesterGpa)}
                    </TableCell>
                    <TableCell>
                      {row.academicStanding ?? '—'} → {row.nextAcademicStanding ?? '—'}
                    </TableCell>
                    <TableCell className="tabular-nums">{row.failedCoursesDelta ?? '—'}</TableCell>
                    <TableCell className="tabular-nums">{row.warningsDelta ?? '—'}</TableCell>
                    <TableCell>
                      <StatusPill tone={tone} className="capitalize">
                        {formatLabel(row.outcomeLabel)}
                      </StatusPill>
                    </TableCell>
                  </tr>
                );
              })
            )}
          </TableBody>
        </TableShell>
      )}

      <Modal open={!!student} onClose={() => setStudent(null)} title="Student outcome timeline" className="max-w-2xl">
        <ModalHeader
          icon={<GraduationCap aria-hidden />}
          tone="neutral"
          title={student ? `${student.studentName} · academic timeline` : 'Academic timeline'}
          description={student?.studentCode ?? undefined}
          onClose={() => setStudent(null)}
        />
        <ModalBody className="max-h-[65vh] space-y-2.5 overflow-y-auto">
          {timeline.isLoading && <p className="text-xs text-ink-muted">Loading timeline…</p>}
          {timeline.data?.semesters.map((term) => (
            <div key={String(term.semesterId)} className="rounded-md border border-line bg-surface-page p-3 text-xs">
              <p className="font-semibold text-ink-primary">
                {String(term.semesterCode)} · GPA {term.semesterGpa == null ? '—' : String(term.semesterGpa)} ·{' '}
                {String(term.academicStanding ?? '—')}
              </p>
              <p className="mt-0.5 text-ink-muted">
                Failed courses: {String(term.failedCourses ?? '—')} · Warnings: {String(term.warnings ?? '—')}
              </p>
              {Array.isArray(term.appointments) &&
                term.appointments.map((appt) => (
                  <p key={String((appt as Record<string, unknown>).id)} className="mt-1 text-brand-ink">
                    Appointment: {String((appt as Record<string, unknown>).scheduledAt)} ·{' '}
                    {String((appt as Record<string, unknown>).status)}
                  </p>
                ))}
            </div>
          ))}
        </ModalBody>
      </Modal>
    </section>
  );
}
