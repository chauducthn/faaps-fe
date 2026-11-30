import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { advisingAnalyticsService, type AdvisingSessionRow, type AdvisorEffectiveness } from '@/modules/advising/services/advisingAnalyticsService';

const fmt = (value: number | null | undefined, digits = 1) => value == null ? '—' : value.toFixed(digits);

export function AdvisingV2AdminReports({ semesterId }: { semesterId: string }) {
  const [tab, setTab] = useState<'effectiveness' | 'sessions'>('effectiveness');
  const [advisorId, setAdvisorId] = useState('');
  const [mode, setMode] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<AdvisingSessionRow | null>(null);
  const [selectedAdvisor, setSelectedAdvisor] = useState<AdvisorEffectiveness | null>(null);
  const [sortBy, setSortBy] = useState<'completedSessions' | 'averageStudentRating' | 'improvedRate' | 'onTimeReportRate'>('completedSessions');
  const advisors = useQuery({ queryKey: ['admin', 'advisor-effectiveness', semesterId],
    queryFn: () => advisingAnalyticsService.effectiveness(semesterId || undefined) });
  const sessions = useQuery({ queryKey: ['admin', 'advising-v2-sessions', semesterId, advisorId, mode, status, page],
    queryFn: () => advisingAnalyticsService.sessions({ semesterId: semesterId || undefined,
      advisorId: advisorId || undefined, mode: mode || undefined, status: status || undefined, page, size: 25 }),
    enabled: tab === 'sessions' });
  const detail = useQuery({ queryKey: ['admin', 'advising-session-detail', selected?.id],
    queryFn: () => advisingAnalyticsService.detail(selected!.id), enabled: !!selected });
  const advisorDetail = useQuery({ queryKey: ['admin', 'advisor-effectiveness-detail', selectedAdvisor?.advisorId, semesterId],
    queryFn: () => advisingAnalyticsService.advisorDetail(selectedAdvisor!.advisorId, semesterId || undefined), enabled: !!selectedAdvisor });
  const exportExcel = async () => {
    const blob = await advisingAnalyticsService.exportExcel(semesterId || undefined);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = 'faaps-advising-effectiveness.xlsx'; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  const sortedAdvisors = [...(advisors.data ?? [])].sort((a, b) => (b[sortBy] ?? -1) - (a[sortBy] ?? -1));
  return <section className="space-y-3 rounded-lg border border-line bg-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-base font-semibold text-ink-primary">Appointment effectiveness</h2><p className="text-xs text-ink-muted">Ratings, follow-up outcomes and individual sessions</p></div>
      <button type="button" onClick={() => void exportExcel()} className="h-9 rounded-md bg-brand px-3 text-sm font-semibold text-white">Export Excel</button>
    </div>
    <div role="tablist" aria-label="Appointment report view" className="flex gap-2 border-b border-line-soft">
      <button type="button" role="tab" aria-selected={tab === 'effectiveness'} onClick={() => setTab('effectiveness')}
        className="px-3 py-2 text-sm font-semibold">Advisor effectiveness</button>
      <button type="button" role="tab" aria-selected={tab === 'sessions'} onClick={() => setTab('sessions')}
        className="px-3 py-2 text-sm font-semibold">Sessions</button>
    </div>
    {tab === 'effectiveness' ? <>
      <select aria-label="Sort advisor effectiveness" value={sortBy} onChange={(event) => setSortBy(event.target.value as typeof sortBy)}
        className="h-9 rounded border border-line px-2 text-sm"><option value="completedSessions">Most completed</option>
        <option value="averageStudentRating">Highest student rating</option><option value="improvedRate">Most improved</option>
        <option value="onTimeReportRate">Reports on time</option></select>
      {advisors.isLoading && <p className="text-sm text-ink-muted">Loading advisor metrics…</p>}
      {advisors.isError && <p role="alert" className="text-sm text-red-600">Could not load advisor metrics.</p>}
      <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead><tr className="border-b border-line text-xs text-ink-muted">
        <th className="p-2">Advisor</th><th className="p-2">Sessions</th><th className="p-2">Completed</th><th className="p-2">Student rating</th>
        <th className="p-2">Improved</th><th className="p-2">Declined</th><th className="p-2">No-show</th><th className="p-2">Confirm time</th><th className="p-2">Report ≤48 h</th>
      </tr></thead><tbody>{sortedAdvisors.map((row) => <tr key={row.advisorId} className="border-b border-line-soft">
        <td className="p-2"><button type="button" onClick={() => setSelectedAdvisor(row)} className="font-semibold text-brand hover:underline">{row.advisorName}</button><span className="block text-xs text-ink-muted">{row.email}</span></td>
        <td className="p-2">{row.totalSessions}</td><td className="p-2">{row.completedSessions}</td><td className="p-2">{fmt(row.averageStudentRating)}</td>
        <td className="p-2">{fmt(row.improvedRate)}%</td><td className="p-2">{fmt(row.declinedRate)}%</td><td className="p-2">{fmt(row.noShowRate)}%</td>
        <td className="p-2">{fmt(row.averageConfirmHours)} h</td><td className="p-2">{fmt(row.onTimeReportRate)}%</td>
      </tr>)}</tbody></table></div>
    </> : <>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Filter advisor" value={advisorId} onChange={(event) => { setAdvisorId(event.target.value); setPage(0); }} className="h-9 rounded border border-line px-2 text-sm">
          <option value="">All advisors</option>{advisors.data?.map((row) => <option key={row.advisorId} value={row.advisorId}>{row.advisorName}</option>)}
        </select>
        <select aria-label="Filter mode" value={mode} onChange={(event) => { setMode(event.target.value); setPage(0); }} className="h-9 rounded border border-line px-2 text-sm">
          <option value="">All modes</option>{['CHAT', 'MEET', 'OFFLINE'].map((value) => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Filter status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(0); }} className="h-9 rounded border border-line px-2 text-sm">
          <option value="">All statuses</option>{['PENDING', 'ACCEPTED', 'AWAITING_REPORT', 'COMPLETED', 'NO_SHOW', 'REJECTED', 'EXPIRED', 'CANCELLED'].map((value) => <option key={value}>{value}</option>)}
        </select>
      </div>
      {sessions.isError && <p role="alert" className="text-sm text-red-600">Could not load sessions.</p>}
      <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead><tr className="border-b border-line text-xs text-ink-muted">
        <th className="p-2">Time</th><th className="p-2">Student</th><th className="p-2">Advisor</th><th className="p-2">Mode</th><th className="p-2">Status</th><th className="p-2">Ratings S / A</th>
      </tr></thead><tbody>{sessions.data?.content.map((row) => <tr key={row.id} className="border-b border-line-soft">
        <td className="p-2"><button type="button" onClick={() => setSelected(row)} className="font-semibold text-brand hover:underline">{new Date(row.scheduledAt).toLocaleString()}</button></td>
        <td className="p-2">{row.studentName}</td><td className="p-2">{row.advisorName}</td><td className="p-2">{row.consultationMode ?? '—'}</td><td className="p-2">{row.status}</td><td className="p-2">{row.studentRating ?? '—'} / {row.advisorRating ?? '—'}</td>
      </tr>)}</tbody></table></div>
      <div className="flex items-center justify-end gap-3 text-sm"><span>{sessions.data?.totalElements ?? 0} sessions</span>
        <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button><span>{page + 1}</span>
        <button type="button" disabled={!sessions.data || page + 1 >= sessions.data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </>}
    {selectedAdvisor && <div role="dialog" aria-modal="true" aria-label="Advisor effectiveness detail" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setSelectedAdvisor(null)}>
      <div className="max-h-[85vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-lg bg-white p-5" onClick={(event) => event.stopPropagation()}>
        <div className="flex justify-between"><h3 className="text-lg font-semibold">{selectedAdvisor.advisorName}</h3><button type="button" onClick={() => setSelectedAdvisor(null)}>Close</button></div>
        {advisorDetail.isLoading && <p className="text-sm">Loading advisor details…</p>}
        {advisorDetail.data && <>
          <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <p>Sessions: <strong>{advisorDetail.data.activity.totalSessions}</strong></p><p>Completed: <strong>{advisorDetail.data.activity.completedSessions}</strong></p>
            <p>Student rating: <strong>{fmt(advisorDetail.data.activity.averageStudentRating)}</strong></p><p>On time: <strong>{fmt(advisorDetail.data.activity.onTimeReportRate)}%</strong></p>
          </div>
          <section><h4 className="font-semibold">Student outcomes</h4>{advisorDetail.data.outcomes.map((row) => <p key={`${row.studentId}-${row.semesterId}`} className="border-b border-line-soft py-1 text-sm">{row.studentName}: {row.outcomeLabel.replaceAll('_', ' ').toLowerCase()} · GPA {row.semesterGpa ?? '—'} → {row.nextSemesterGpa ?? '—'}</p>)}</section>
          <section><h4 className="font-semibold">Recent sessions</h4>{advisorDetail.data.sessions.map((row) => <button key={row.id} type="button" onClick={() => { setSelectedAdvisor(null); setSelected(row); }} className="block w-full border-b border-line-soft py-1 text-left text-sm text-brand">{new Date(row.scheduledAt).toLocaleString()} · {row.studentName} · {row.status}</button>)}
            <button type="button" onClick={() => { setAdvisorId(selectedAdvisor.advisorId); setPage(0); setTab('sessions'); setSelectedAdvisor(null); }} className="mt-2 text-sm font-semibold text-brand hover:underline">View all sessions</button>
          </section>
        </>}
      </div>
    </div>}
    {selected && <div role="dialog" aria-modal="true" aria-label="Advising session detail" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setSelected(null)}>
      <div className="max-h-[85vh] w-full max-w-2xl space-y-3 overflow-y-auto rounded-lg bg-white p-5" onClick={(event) => event.stopPropagation()}>
        <div className="flex justify-between"><h3 className="text-lg font-semibold">{selected.studentName} · {selected.advisorName}</h3><button type="button" onClick={() => setSelected(null)}>Close</button></div>
        {detail.isLoading && <p className="text-sm">Loading session…</p>}
        {detail.data && <>
          <p className="text-sm">{String(detail.data.session.status)} · {String(detail.data.session.consultationMode ?? '—')} · {String(detail.data.session.scheduledAt)}</p>
          <section><h4 className="font-semibold">Report</h4><p className="whitespace-pre-wrap text-sm">{String(detail.data.report.summary || 'No report yet')}</p>
            {Boolean(detail.data.report.outcome) && <p className="text-sm">Outcome: {String(detail.data.report.outcome)}</p>}
            {Boolean(detail.data.report.internalNote) && <p className="text-sm">Internal note: {String(detail.data.report.internalNote)}</p>}</section>
          <section><h4 className="font-semibold">Ratings</h4>{detail.data.ratings.map((rating) => <p key={String(rating.id)} className="text-sm">{String(rating.raterRole)}: {String(rating.overall)}/5 · {String(rating.comment ?? '')}</p>)}</section>
          <section><h4 className="font-semibold">Chat transcript</h4>{detail.data.messages.map((message) => <p key={String(message.id)} className="border-b border-line-soft py-1 text-sm"><strong>{String(message.senderName ?? message.senderRole)}:</strong> {String(message.content)}</p>)}</section>
        </>}
      </div>
    </div>}
  </section>;
}
