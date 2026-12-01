// Compact Overview layout for the integrated Student Profile tab inside AppointmentActionModal,
// combining KPIs, Contact & Academic info, Graduation & OJT status, and the semester table.

import { useQuery } from '@tanstack/react-query';
import {
  WarningCircle as AlertCircle,
  CalendarBlank as CalendarDays,
  CheckCircle as CheckCircle2,
  EnvelopeSimple as Mail,
  GraduationCap,
  Phone,
  User as UserRound,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import {
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableShell,
} from '@/shared/components/common/table/TablePrimitives';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import { advisorService, type AdvisorStudentDetail } from '../../../advising/services/advisorService';
import { AcademicStatusPill, ProgressBar } from '../../../advising/components/student360/shared';
import { buildGraduationConditions } from '../../../advising/components/student360/StudentGraduationTab';

const OJT_LABEL: Record<string, string> = {
  NOT_STARTED: 'Not started',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
};

export function CompactStudentOverview({
  detail,
  studentId,
  requestCount,
}: {
  detail: AdvisorStudentDetail;
  studentId: string;
  requestCount: number;
}) {
  const graduationQuery = useQuery({
    queryKey: ['advisor', 'graduation-check', studentId],
    queryFn: () => advisorService.getGraduationCheck(studentId),
    enabled: Boolean(studentId),
    staleTime: 1000 * 30,
  });

  const profile = detail.profile;
  const progress = detail.progress;
  const semesters = progress?.semesters ?? [];
  const earned = progress?.earnedCredits ?? 0;
  const required = progress?.requiredCredits ?? 0;
  const check = graduationQuery.data ?? null;
  const conditions = check ? buildGraduationConditions(check) : [];
  const ojtText = check ? (OJT_LABEL[check.ojtStatus] ?? check.ojtStatus) : '—';

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-hidden p-4">
      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'GPA', value: progress?.currentGpa?.toFixed(2) ?? '—', bar: false },
          { label: 'Credits earned', value: `${earned}/${required}`, bar: true },
          { label: 'Courses done', value: `${progress?.completedCourses ?? 0}/${progress?.curriculumCourses ?? 0}`, bar: false },
          { label: 'Advising requests', value: String(requestCount), bar: false },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-lg border border-line bg-white px-4 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">{kpi.label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight text-ink-primary">{kpi.value}</p>
            {kpi.bar ? <ProgressBar value={earned} max={required} /> : null}
          </div>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 gap-3.5 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col gap-3.5 overflow-y-auto overscroll-contain">
          <section className="rounded-lg border border-line bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Contact &amp; Academic</h3>
              <AcademicStatusPill status={profile?.academicStatus ?? null} />
            </div>
            <dl className="mt-2.5 space-y-2 text-xs">
              {[
                { icon: UserRound, label: 'Student ID', value: profile?.studentCode ?? '—', mono: true },
                { icon: Mail, label: 'Email', value: profile?.email ?? '—' },
                { icon: Phone, label: 'Phone', value: profile?.phone ?? '—' },
                { icon: CalendarDays, label: 'Date of birth', value: profile?.dateOfBirth ?? '—' },
                {
                  icon: GraduationCap,
                  label: 'Major',
                  value: `${profile?.majorName ?? '—'} · ${profile?.cohort ?? '—'} · Sem ${profile?.currentSemester ?? '—'}`,
                },
              ].map(({ icon: Icon, label, value, mono }) => (
                <div key={label} className="flex items-center justify-between gap-3">
                  <dt className="flex shrink-0 items-center gap-1.5 text-ink-muted">
                    <Icon className="size-3.5 text-ink-subtle" aria-hidden />
                    {label}
                  </dt>
                  <dd className={cn('truncate text-right font-semibold text-ink-primary', mono && 'font-mono')}>
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="flex-1 rounded-lg border border-line bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Graduation &amp; OJT</h3>
              {check ? (
                <div className="flex items-center gap-1.5">
                  <StatusPill tone={check.ojtStatus === 'COMPLETED' ? 'success' : check.ojtStatus === 'IN_PROGRESS' ? 'warning' : 'neutral'}>
                    OJT: {ojtText}
                  </StatusPill>
                  <StatusPill tone={check.eligible ? 'success' : 'danger'}>
                    {check.eligible ? 'Eligible' : 'Not eligible'}
                  </StatusPill>
                </div>
              ) : null}
            </div>

            {!check ? (
              <p className="mt-3 text-xs text-ink-muted">
                {graduationQuery.isLoading ? 'Loading graduation check…' : 'No graduation data available yet.'}
              </p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {conditions.map((c) => (
                  <li key={c.label} className="flex items-start gap-2 text-xs">
                    {c.done ? (
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" aria-hidden />
                    ) : (
                      <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink-primary">{c.label}</p>
                      <p className="text-[11px] text-ink-subtle">{c.hint}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-white">
          <header className="shrink-0 border-b border-line-soft px-4 py-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Progress by semester</h3>
          </header>
          {semesters.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-ink-muted">No semester progress is available yet.</p>
          ) : (
            <TableShell stickyHeader className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white">
              <thead>
                <tr>
                  <TableHead>Semester</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead align="right">GPA</TableHead>
                  <TableHead align="right">Credits</TableHead>
                </tr>
              </thead>
              <TableBody>
                {semesters.map((s) => (
                  <TableRow key={s.code}>
                    <TableCell className="font-medium text-ink-primary">{s.name}</TableCell>
                    <TableCell className="font-mono text-xs text-ink-secondary">{s.code}</TableCell>
                    <TableCell align="right" className="font-semibold text-ink-primary">
                      {typeof s.semesterGpa === 'number' && Number.isFinite(s.semesterGpa)
                        ? s.semesterGpa.toFixed(2)
                        : '—'}
                    </TableCell>
                    <TableCell align="right" className="text-ink-secondary">
                      {s.creditsEarned ?? 0}/{s.creditsEnrolled ?? 0}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </TableShell>
          )}
        </section>
      </div>
    </div>
  );
}
