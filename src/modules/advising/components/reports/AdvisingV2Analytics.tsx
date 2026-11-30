import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { advisingAnalyticsService, type StudentOutcome } from '../../services/advisingAnalyticsService';

const label = (value: string) => value.replaceAll('_', ' ').toLowerCase();
const number = (value: number | null | undefined, digits = 1) => value == null ? '—' : value.toFixed(digits);

export function AdvisingV2Analytics({ semesterId }: { semesterId: string }) {
  const activity = useQuery({ queryKey: ['advisor', 'advising-activity', semesterId],
    queryFn: () => advisingAnalyticsService.activity(semesterId || undefined) });
  const outcomes = useQuery({ queryKey: ['advisor', 'student-outcomes', semesterId],
    queryFn: () => advisingAnalyticsService.outcomes(semesterId || undefined) });
  const [filter, setFilter] = useState('ALL');
  const [student, setStudent] = useState<StudentOutcome | null>(null);
  const timeline = useQuery({ queryKey: ['advisor', 'student-outcome-timeline', student?.studentId],
    queryFn: () => advisingAnalyticsService.timeline(student!.studentId), enabled: !!student });
  const rows = (outcomes.data ?? []).filter((row) => filter === 'ALL' || row.outcomeLabel === filter);
  return <div className="space-y-4">
    <section className="space-y-3 rounded-lg border border-line bg-white p-4">
      <h2 className="text-base font-semibold text-ink-primary">Advising activity</h2>
      {activity.isError && <p role="alert" className="text-sm text-red-600">Could not load advising activity.</p>}
      {activity.isLoading && <p className="text-sm text-ink-muted">Loading activity…</p>}
      {activity.data && <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ['Sessions', String(activity.data.totalSessions)], ['Completed', String(activity.data.completedSessions)],
            ['Students advised', String(activity.data.distinctStudents)], ['Student rating', number(activity.data.averageStudentRating)],
            ['No-show', `${number(activity.data.noShowRate)}%`], ['Reject / expire', `${number(activity.data.rejectExpireRate)}%`],
            ['Confirm time', `${number(activity.data.averageConfirmHours)} h`], ['Reports within 48 h', `${number(activity.data.onTimeReportRate)}%`],
          ].map(([name, value]) => <div key={name} className="rounded-md border border-line-soft bg-surface-page p-3">
            <p className="text-xs text-ink-muted">{name}</p><p className="mt-1 text-lg font-semibold text-ink-primary">{value}</p>
          </div>)}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Breakdown title="By status" values={activity.data.statusCounts} />
          <Breakdown title="By format" values={activity.data.modeCounts} />
        </div>
      </>}
    </section>
    <section className="space-y-3 rounded-lg border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-ink-primary">Student outcomes</h2>
        <select aria-label="Filter student outcomes" value={filter} onChange={(event) => setFilter(event.target.value)}
          className="h-9 rounded-md border border-line bg-white px-2 text-sm">
          <option value="ALL">All outcomes</option>
          {['IMPROVED', 'STABLE', 'DECLINED', 'INSUFFICIENT_DATA'].map((value) => <option key={value} value={value}>{label(value)}</option>)}
        </select>
      </div>
      {outcomes.isError && <p role="alert" className="text-sm text-red-600">Could not load student outcomes.</p>}
      {outcomes.isLoading && <p className="text-sm text-ink-muted">Loading outcomes…</p>}
      <div className="overflow-x-auto"><table className="min-w-full text-left text-sm">
        <thead><tr className="border-b border-line text-xs text-ink-muted"><th className="p-2">Student</th><th className="p-2">Sessions</th><th className="p-2">GPA S → S+1</th><th className="p-2">Standing</th><th className="p-2">Failed Δ</th><th className="p-2">Warnings Δ</th><th className="p-2">Outcome</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={`${row.studentId}-${row.semesterId ?? ''}`} className="border-b border-line-soft">
          <td className="p-2"><button type="button" onClick={() => setStudent(row)} className="font-semibold text-brand hover:underline">{row.studentName}</button><span className="block text-xs text-ink-muted">{row.studentCode}</span></td>
          <td className="p-2">{row.sessionCount}</td><td className="p-2">{number(row.semesterGpa, 2)} → {number(row.nextSemesterGpa, 2)}</td>
          <td className="p-2">{row.academicStanding ?? '—'} → {row.nextAcademicStanding ?? '—'}</td>
          <td className="p-2">{row.failedCoursesDelta ?? '—'}</td><td className="p-2">{row.warningsDelta ?? '—'}</td>
          <td className="p-2 capitalize">{label(row.outcomeLabel)}</td>
        </tr>)}</tbody>
      </table>{!outcomes.isLoading && rows.length === 0 && <p className="p-3 text-sm text-ink-muted">No outcomes for this selection.</p>}</div>
    </section>
    {student && <div role="dialog" aria-modal="true" aria-label="Student outcome timeline" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setStudent(null)}>
      <div className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-5" onClick={(event) => event.stopPropagation()}>
        <div className="flex justify-between gap-3"><h2 className="text-lg font-semibold">{student.studentName} · academic timeline</h2><button type="button" onClick={() => setStudent(null)}>Close</button></div>
        {timeline.isLoading && <p className="mt-3 text-sm">Loading timeline…</p>}
        {timeline.data?.semesters.map((term) => <div key={String(term.semesterId)} className="mt-3 rounded-md border border-line p-3 text-sm">
          <p className="font-semibold">{String(term.semesterCode)} · GPA {term.semesterGpa == null ? '—' : String(term.semesterGpa)} · {String(term.academicStanding ?? '—')}</p>
          <p className="text-ink-muted">Failed courses: {String(term.failedCourses ?? '—')} · Warnings: {String(term.warnings ?? '—')}</p>
          {Array.isArray(term.appointments) && term.appointments.map((appointment) => <p key={String((appointment as Record<string, unknown>).id)} className="mt-1 text-xs text-brand">Appointment: {String((appointment as Record<string, unknown>).scheduledAt)} · {String((appointment as Record<string, unknown>).status)}</p>)}
        </div>)}
      </div>
    </div>}
  </div>;
}

function Breakdown({ title, values }: { title: string; values: Record<string, number> }) {
  const max = Math.max(1, ...Object.values(values));
  return <div><h3 className="mb-2 text-sm font-semibold">{title}</h3><div className="space-y-2">{Object.entries(values).map(([name, count]) =>
    <div key={name} className="text-xs"><div className="mb-1 flex justify-between"><span className="capitalize">{label(name)}</span><span>{count}</span></div>
      <div className="h-2 rounded bg-surface-page"><div className="h-2 rounded bg-brand" style={{ width: `${count / max * 100}%` }} /></div></div>)}</div></div>;
}
