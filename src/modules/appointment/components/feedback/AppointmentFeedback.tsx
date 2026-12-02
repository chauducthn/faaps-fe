// Consultation report form (advisor) and read-only summary card (student).

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { advisorCopilotApi } from '@/modules/advising/services/advisorCopilotApi';
import { appointmentService } from '../../services/appointmentService';

export { AppointmentRatingForm } from './AppointmentRatingForm';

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
  const report = useQuery({
    queryKey: ['appointment-report', appointmentId, 'advisor'],
    queryFn: () => appointmentService.getReport(appointmentId, 'advisor'),
  });
  const revisions = useQuery({
    queryKey: ['appointment-report-revisions', appointmentId],
    queryFn: () => appointmentService.getReportRevisions(appointmentId),
  });
  const [summary, setSummary] = useState('');
  const [internalNote, setInternalNote] = useState('');

  useEffect(() => {
    if (!report.data) return;
    setSummary(report.data.summary ?? '');
    setInternalNote(report.data.internalNote ?? '');
  }, [report.data]);

  const save = useMutation({
    mutationFn: () =>
      appointmentService.saveReport(appointmentId, { summary, outcome: '', internalNote, actionItems: [] }),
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
      const transcript =
        consultationMode === 'CHAT'
          ? (await appointmentService.getChatMessages(appointmentId, 'advisor'))
              .map((message) => `${message.senderRole}: ${message.content}`)
              .join('\n')
          : '';
      const result = await advisorCopilotApi.draftSessionSummary(appointmentId, {
        rawNotes: [summary, transcript].filter(Boolean).join('\n\n'),
      });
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
        <button
          type="button"
          onClick={() => void draft()}
          className="h-8 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-ink-secondary hover:bg-surface-hover"
        >
          AI draft
        </button>
      </div>
      {report.isLoading ? <p className="text-xs text-ink-muted">Loading report…</p> : null}
      <Field label="Summary" value={summary} onChange={setSummary} required />
      <Field label="Internal note" value={internalNote} onChange={setInternalNote} />
      <button
        type="button"
        disabled={!summary.trim() || save.isPending}
        onClick={() => save.mutate()}
        className="inline-flex h-9 items-center rounded-md bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
      >
        {save.isPending ? 'Saving report…' : 'Save report'}
      </button>
      {Boolean(revisions.data?.length) && (
        <details className="border-t border-line-soft pt-3 text-sm">
          <summary className="cursor-pointer font-semibold text-ink-secondary">
            Revision history ({revisions.data?.length})
          </summary>
          <div className="mt-2 space-y-2">
            {revisions.data?.map((revision) => (
              <div key={revision.id} className="rounded border border-line-soft p-2">
                <p className="text-xs text-ink-muted">{new Date(revision.editedAt).toLocaleString()}</p>
                <p className="whitespace-pre-wrap">{revision.summary}</p>
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}

export function StudentAppointmentReport({ appointmentId }: { appointmentId: string }) {
  const report = useQuery({
    queryKey: ['appointment-report', appointmentId, 'student'],
    queryFn: () => appointmentService.getReport(appointmentId, 'student'),
  });
  if (report.isLoading) return <p className="text-xs text-ink-muted">Loading consultation report…</p>;
  if (!report.data?.summary) return null;
  return (
    <section className="space-y-2 rounded-lg border border-line bg-white p-4">
      <h3 className="text-sm font-semibold text-ink-primary">Consultation report</h3>
      <p className="whitespace-pre-wrap text-sm text-ink-secondary">{report.data.summary}</p>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-ink-secondary">
      {label}
      {required ? ' *' : ''}
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        maxLength={5000}
        className={`${inputClass} h-24 resize-none py-2`}
      />
    </label>
  );
}

const inputClass =
  'h-9 w-full rounded-md border border-line bg-white px-3 text-sm text-ink-primary ' +
  'placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';
