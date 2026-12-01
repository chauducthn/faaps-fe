import { useEffect, useState } from 'react';
import { Star, Plus, Trash } from '@phosphor-icons/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { appointmentService, type AppointmentActionItem, type AppointmentRatingInput } from '../../services/appointmentService';
import { advisorCopilotApi } from '@/modules/advising/services/advisorCopilotApi';
import { toast } from 'sonner';

export function ConsultationReportForm({
  appointmentId,
  consultationMode,
  bare = false,
}: {
  appointmentId: string;
  consultationMode?: string | null;
  bare?: boolean;
}) {
  const qc = useQueryClient();
  const report = useQuery({ queryKey: ['appointment-report', appointmentId, 'advisor'],
    queryFn: () => appointmentService.getReport(appointmentId, 'advisor') });
  const revisions = useQuery({ queryKey: ['appointment-report-revisions', appointmentId],
    queryFn: () => appointmentService.getReportRevisions(appointmentId) });
  const [summary, setSummary] = useState('');
  const [outcome, setOutcome] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [items, setItems] = useState<AppointmentActionItem[]>([]);
  useEffect(() => {
    if (!report.data) return;
    setSummary(report.data.summary ?? '');
    setOutcome(report.data.outcome ?? '');
    setInternalNote(report.data.internalNote ?? '');
    setItems(report.data.actionItems ?? []);
  }, [report.data]);
  const save = useMutation({
    mutationFn: () => appointmentService.saveReport(appointmentId, { summary, outcome, internalNote, actionItems: items }),
    onSuccess: (data) => {
      qc.setQueryData(['appointment-report', appointmentId, 'advisor'], data);
      qc.invalidateQueries({ queryKey: ['appointment-report-revisions', appointmentId] });
      qc.invalidateQueries({ queryKey: ['appointments'] });
      toast.success('Consultation report saved.');
    },
    onError: () => toast.error('Could not save the consultation report.'),
  });
  const draft = async () => {
    try {
      const transcript = consultationMode === 'CHAT'
        ? (await appointmentService.getChatMessages(appointmentId, 'advisor')).map((message) =>
          `${message.senderRole}: ${message.content}`).join('\n') : '';
      const result = await advisorCopilotApi.draftSessionSummary(appointmentId,
        { rawNotes: [summary, transcript].filter(Boolean).join('\n\n') });
      setSummary(result.content);
    } catch {
      toast.error('AI draft is unavailable right now.');
    }
  };

  return (
    <section className={bare ? 'space-y-3.5' : 'space-y-3 rounded-lg border border-line bg-white p-4'}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Session notes</p>
          <h3 className="text-sm font-semibold text-ink-primary">Consultation report</h3>
        </div>
        <button type="button" onClick={() => void draft()} className="h-8 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-ink-secondary hover:bg-surface-hover">AI draft</button>
      </div>
      {report.isLoading ? <p className="text-xs text-ink-muted">Loading report…</p> : null}
      <Field label="Summary" value={summary} onChange={setSummary} required />
      <Field label="Outcome" value={outcome} onChange={setOutcome} />
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-ink-secondary">Action items</p>
          <button type="button" onClick={() => setItems((current) => [...current, { content: '', dueDate: '' }])}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-line px-2 text-xs text-ink-secondary hover:bg-surface-hover"><Plus className="size-4" aria-hidden />Add item</button>
        </div>
        {items.map((item, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_150px_32px]">
            <input aria-label={`Action item ${index + 1}`} value={item.content} maxLength={500}
              onChange={(event) => setItems((current) => current.map((row, i) => i === index ? { ...row, content: event.target.value } : row))}
              placeholder="Next step" className={inputClass} />
            <input aria-label={`Action item ${index + 1} due date`} type="date" value={item.dueDate}
              onChange={(event) => setItems((current) => current.map((row, i) => i === index ? { ...row, dueDate: event.target.value } : row))}
              className={inputClass} />
            <button type="button" aria-label={`Remove action item ${index + 1}`} onClick={() => setItems((current) => current.filter((_, i) => i !== index))}
              className="inline-flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover"><Trash className="size-4" aria-hidden /></button>
          </div>
        ))}
      </div>
      <Field label="Internal note (advisor and admin only)" value={internalNote} onChange={setInternalNote} />
      <button type="button" disabled={!summary.trim() || save.isPending} onClick={() => save.mutate()}
        className="inline-flex h-9 items-center rounded-md bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50">
        {save.isPending ? 'Saving report…' : 'Save report'}
      </button>
      {Boolean(revisions.data?.length) && <details className="border-t border-line-soft pt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-ink-secondary">Revision history ({revisions.data?.length})</summary>
        <div className="mt-2 space-y-2">{revisions.data?.map((revision) => <div key={revision.id} className="rounded border border-line-soft p-2">
          <p className="text-xs text-ink-muted">{new Date(revision.editedAt).toLocaleString()}</p>
          <p className="whitespace-pre-wrap">{revision.summary}</p>
          {revision.outcome && <p className="text-xs">Outcome: {revision.outcome}</p>}
        </div>)}</div>
      </details>}
    </section>
  );
}

export function StudentAppointmentReport({ appointmentId }: { appointmentId: string }) {
  const report = useQuery({ queryKey: ['appointment-report', appointmentId, 'student'],
    queryFn: () => appointmentService.getReport(appointmentId, 'student') });
  if (report.isLoading) return <p className="text-xs text-ink-muted">Loading consultation report…</p>;
  if (!report.data?.summary) return null;
  return (
    <section className="space-y-2 rounded-lg border border-line bg-white p-4">
      <h3 className="text-sm font-semibold text-ink-primary">Consultation report</h3>
      <p className="whitespace-pre-wrap text-sm text-ink-secondary">{report.data.summary}</p>
      {report.data.outcome && <p className="whitespace-pre-wrap text-sm text-ink-secondary"><strong>Outcome:</strong> {report.data.outcome}</p>}
      {report.data.actionItems?.length ? <ul className="list-disc space-y-1 pl-5 text-sm text-ink-secondary">
        {report.data.actionItems.map((item, index) => <li key={item.id ?? index}>{item.content}{item.dueDate ? ` · due ${item.dueDate}` : ''}</li>)}
      </ul> : null}
    </section>
  );
}

export function AppointmentRatingForm({
  appointmentId,
  role,
  bare = false,
}: {
  appointmentId: string;
  role: 'student' | 'advisor';
  bare?: boolean;
}) {
  const [values, setValues] = useState<AppointmentRatingInput>({ overall: 0, criterion1: 0, criterion2: 0, criterion3: 0, comment: '' });
  const [submitted, setSubmitted] = useState(false);
  const qc = useQueryClient();
  const ratings = useQuery({ queryKey: ['appointment-rating', appointmentId, role],
    queryFn: () => appointmentService.getRatings(appointmentId, role) });
  const mutation = useMutation({
    mutationFn: () => appointmentService.submitRating(appointmentId, role, values),
    onSuccess: () => { setSubmitted(true); qc.invalidateQueries({ queryKey: ['appointment-rating', appointmentId] }); },
    onError: () => toast.error('Rating could not be submitted. It may already have been sent.'),
  });
  const counterpart = role === 'advisor' ? ratings.data?.counterpartRating : null;
  if (submitted || ratings.data?.myRating) return <div className="space-y-2">
    <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">Your rating has been submitted.</p>
    {counterpart && <p className="rounded-md border border-line bg-white p-3 text-sm text-ink-secondary">Student feedback: {counterpart.overall}/5{counterpart.comment ? ` · ${counterpart.comment}` : ''}</p>}
  </div>;
  const criteria = role === 'student' ? ['Helpfulness', 'Punctuality', 'Attitude'] : ['Preparation', 'Cooperation', 'Punctuality'];
  const keys = ['criterion1', 'criterion2', 'criterion3'] as const;
  return (
    <section className={bare ? 'space-y-3.5' : 'space-y-3 rounded-lg border border-line bg-white p-4'}>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Feedback</p>
        <h3 className="text-sm font-semibold text-ink-primary">Rate this appointment</h3>
      </div>
      <div className="divide-y divide-line-soft rounded-md border border-line-soft bg-white px-3">
        {[['overall', 'Overall'], ...criteria.map((label, i) => [keys[i], label])].map(([key, label]) => (
          <div key={key} className="flex items-center justify-between gap-3 py-2">
            <span className="text-xs font-medium text-ink-secondary">{label}</span>
            <div className="flex" role="group" aria-label={`${label} rating`}>
              {[1, 2, 3, 4, 5].map((score) => (
                <button key={score} type="button" aria-label={`${label}: ${score} stars`} aria-pressed={values[key as keyof AppointmentRatingInput] === score}
                  onClick={() => setValues((current) => ({ ...current, [key]: score }))} className="rounded-sm p-1 text-brand focus-visible:ring-2 focus-visible:ring-brand/40">
                  <Star className="size-4" weight={Number(values[key as keyof AppointmentRatingInput]) >= score ? 'fill' : 'light'} aria-hidden />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <textarea aria-label="Rating comment" value={values.comment} maxLength={1000} onChange={(event) => setValues((current) => ({ ...current, comment: event.target.value }))}
        rows={3} placeholder="Optional comment" className={`${inputClass} h-24 resize-none py-2`} />
      <button type="button" disabled={mutation.isPending || [values.overall, values.criterion1, values.criterion2, values.criterion3].some((value) => value < 1)}
        onClick={() => mutation.mutate()} className="h-9 rounded-md bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50">
        {mutation.isPending ? 'Submitting…' : 'Submit rating'}
      </button>
      {counterpart && <p className="rounded-md bg-surface-page p-2 text-sm">Student feedback: {counterpart.overall}/5{counterpart.comment ? ` · ${counterpart.comment}` : ''}</p>}
    </section>
  );
}

function Field({ label, value, onChange, required = false }: { label: string; value: string; onChange: (value: string) => void; required?: boolean }) {
  return <label className="flex flex-col gap-1 text-xs font-medium text-ink-secondary">{label}{required ? ' *' : ''}
    <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={3} maxLength={5000}
      className={`${inputClass} h-24 resize-none py-2`} /></label>;
}

const inputClass = 'h-9 w-full rounded-md border border-line bg-white px-3 text-sm text-ink-primary placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';
