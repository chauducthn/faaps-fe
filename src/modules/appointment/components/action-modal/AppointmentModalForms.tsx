// Inline action forms (Meet link, Offline location, Consultation summary + AI draft, Reason)
// for the advisor appointment action modal.

import { useState } from 'react';
import { FileText, Sparkle, SpinnerGap } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { advisorCopilotApi } from '@/modules/advising/services/advisorCopilotApi';
import { apiMessage } from '@/shared/lib/apiMessage';
import { cn } from '@/shared/lib/utils';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import type { AdvisorAppointment } from '../../types/appointment';
import type { ActionMode } from './types';

const INPUT_CLASS =
  'h-9 rounded-md border border-line bg-white px-3 text-sm text-ink-primary transition-colors ' +
  'placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';

const TEXTAREA_CLASS =
  'w-full resize-none rounded-md border border-line bg-white px-3 py-2 text-sm text-ink-primary ' +
  'outline-none placeholder:text-ink-subtle transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15';

interface AppointmentModalFormsProps {
  appointment: AdvisorAppointment;
  mode: ActionMode;
  reason: string;
  onReasonChange: (value: string) => void;
  summary: string;
  onSummaryChange: (value: string) => void;
  meetingLink: string;
  onMeetingLinkChange: (value: string) => void;
  location: string;
  onLocationChange: (value: string) => void;
  onTouch: () => void;
  reasonMissing: boolean;
  summaryMissing: boolean;
}

export function AppointmentModalForms({
  appointment, mode, reason, onReasonChange, summary, onSummaryChange,
  meetingLink, onMeetingLinkChange, location, onLocationChange,
  onTouch, reasonMissing, summaryMissing,
}: AppointmentModalFormsProps) {
  const isPending = appointment.status === 'PENDING';
  const isCompleted = appointment.status === 'COMPLETED';
  const reasonLabel =
    mode === 'cancel' ? 'Reason for cancelling' : mode === 'noShow' ? 'Reason for no-show' : 'Reason for declining';

  return (
    <>
      {isPending && appointment.consultationMode === 'MEET' && (
        <label className="flex flex-col gap-1.5 rounded-lg border border-line bg-white p-4 text-xs font-medium text-ink-secondary">
          <span>
            Google Meet link <span className="font-normal text-ink-muted">· optional if Google Calendar is connected</span>
          </span>
          <input value={meetingLink} onChange={(e) => onMeetingLinkChange(e.target.value)} type="url"
            placeholder="https://meet.google.com/..." className={INPUT_CLASS} />
          {meetingLink.trim().length === 0 && (
            <span className="text-[11px] font-normal text-amber-700">
              Google Calendar will create a link if connected; otherwise paste one.
            </span>
          )}
        </label>
      )}

      {isPending && appointment.consultationMode === 'OFFLINE' && (
        <label className="flex flex-col gap-1.5 rounded-lg border border-line bg-white p-4 text-xs font-medium text-ink-secondary">
          Confirm meeting location
          <input value={location} onChange={(e) => onLocationChange(e.target.value)} maxLength={255}
            placeholder="e.g. Room 204, Alpha Building" className={INPUT_CLASS} />
        </label>
      )}

      {(isCompleted || mode === 'complete' || mode === 'editSummary') && (
        <div className="rounded-lg border border-line bg-white p-4">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-ink-primary">
            <FileText className="size-4 text-ink-subtle" aria-hidden />
            Consultation summary
            {isCompleted && mode !== 'editSummary' && (
              <span className="ml-auto"><StatusPill tone="neutral">Completed</StatusPill></span>
            )}
          </h3>

          {mode === 'complete' || mode === 'editSummary' ? (
            <div className="mt-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="consultation-summary" className="text-xs font-medium text-ink-secondary">
                  Summary <span className="text-red-500">*</span>
                </label>
                <SummaryAiButton appointmentId={appointment.id} notes={summary} onDraft={onSummaryChange} />
              </div>
              <textarea id="consultation-summary" rows={4} value={summary} onChange={(e) => onSummaryChange(e.target.value)}
                onBlur={onTouch} maxLength={1000} className={TEXTAREA_CLASS}
                placeholder="Record the advice given, the decisions made, and the next steps for the student..." />
              <p className={cn('text-[11px]', summaryMissing ? 'font-semibold text-red-600' : 'text-ink-subtle')}>
                {summaryMissing ? 'Please enter a summary before completing.' : 'The student will see this summary in their history.'}
              </p>
            </div>
          ) : (
            <div className="mt-2">
              <p className={cn('rounded-md bg-surface-page px-3.5 py-2.5 text-sm',
                appointment.consultationSummary ? 'whitespace-pre-wrap text-ink-secondary' : 'text-ink-subtle')}>
                {appointment.consultationSummary || 'There is no summary for this appointment yet.'}
              </p>
            </div>
          )}
        </div>
      )}

      {(mode === 'reject' || mode === 'cancel' || mode === 'noShow') && (
        <div className="rounded-lg border border-line bg-white p-4">
          <label htmlFor="cancel-reason" className="text-xs font-medium text-ink-secondary">
            {reasonLabel} <span className="text-red-500">*</span>
          </label>
          <textarea
            id="cancel-reason" rows={3} value={reason} onChange={(e) => onReasonChange(e.target.value)}
            onBlur={onTouch} maxLength={300}
            placeholder={
              mode === 'cancel'
                ? 'Enter a reason so the student can reschedule proactively...'
                : mode === 'noShow'
                  ? 'Enter the reason the student did not attend the advising session...'
                  : 'Let the student know why this request was not accepted...'
            }
            className={cn(TEXTAREA_CLASS, 'mt-2 focus:border-red-400 focus:ring-red-400/20')}
          />
          <p className={cn('mt-1 text-[11px]', reasonMissing ? 'font-semibold text-red-600' : 'text-ink-subtle')}>
            {reasonMissing ? 'A reason is required.' : 'The student will see this note.'}
          </p>
        </div>
      )}
    </>
  );
}

function toPlainSummary(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+\s*/gm, '').replace(/^\s*\*\s+/gm, '- ').trim().slice(0, 1000);
}

function SummaryAiButton({
  appointmentId,
  notes,
  onDraft,
}: {
  appointmentId: string;
  notes: string;
  onDraft: (value: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const empty = notes.trim().length === 0;

  const run = async () => {
    setBusy(true);
    try {
      const result = await advisorCopilotApi.draftSessionSummary(appointmentId, { rawNotes: notes.trim() });
      onDraft(toPlainSummary(result.content));
      if (result.fallback) toast.info('AI is not available right now; your notes were formatted with a template.');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void run()}
      disabled={busy || empty}
      title={empty ? 'Type a few rough notes first' : 'Rewrite your notes as a structured summary'}
      className={
        'inline-flex h-7 items-center gap-1.5 rounded-md border border-line px-2 text-[11px] ' +
        'font-semibold text-ink-secondary transition-colors hover:bg-surface-hover ' +
        'disabled:cursor-not-allowed disabled:opacity-50'
      }
    >
      {busy ? <SpinnerGap className="size-3.5 animate-spin" aria-hidden /> : <Sparkle className="size-3.5" aria-hidden />}
      Structure with AI
    </button>
  );
}
