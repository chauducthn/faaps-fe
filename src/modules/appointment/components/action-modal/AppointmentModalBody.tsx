// Scrollable details and inline form body for the advisor appointment action modal.

import { useState } from 'react';
import { Clock, FileText, ChatCenteredDots as MessageSquareWarning, Sparkle, SpinnerGap, User } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { advisorCopilotApi } from '@/modules/advising/services/advisorCopilotApi';
import { apiMessage } from '@/shared/lib/apiMessage';
import { cn } from '@/shared/lib/utils';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import type { AdvisorAppointment } from '../../types/appointment';
import { APPOINTMENT_RESULT_UPDATE_ENABLED, type ActionMode } from './types';
import { AppointmentContextLinks } from './AppointmentContextLinks';
import { AppointmentChatPanel } from '../chat/AppointmentChatPanel';
import { AppointmentRatingForm, ConsultationReportForm } from '../feedback/AppointmentFeedback';

interface AppointmentModalBodyProps {
  appointment: AdvisorAppointment;
  mode: ActionMode;
  reason: string;
  onReasonChange: (value: string) => void;
  summary: string;
  onSummaryChange: (value: string) => void;
  onTouch: () => void;
  reasonMissing: boolean;
  summaryMissing: boolean;
  meetingLink: string;
  onMeetingLinkChange: (value: string) => void;
  location: string;
  onLocationChange: (value: string) => void;
}

export function AppointmentModalBody({
  appointment,
  mode,
  reason,
  onReasonChange,
  summary,
  onSummaryChange,
  onTouch,
  reasonMissing,
  summaryMissing,
  meetingLink,
  onMeetingLinkChange,
  location,
  onLocationChange,
}: AppointmentModalBodyProps) {
  const isPending = appointment.status === 'PENDING';
  const isAccepted = appointment.status === 'ACCEPTED';
  const isAwaitingReport = appointment.status === 'AWAITING_REPORT';
  const isCompleted = appointment.status === 'COMPLETED';
  const reasonLabel =
    mode === 'cancel' ? 'Reason for cancelling' : mode === 'noShow' ? 'Reason for no-show' : 'Reason for declining';

  return (
    <div className="min-h-0 flex-1 overflow-auto bg-surface-page p-5">
      <div className="space-y-4">
        <div className="grid gap-3 rounded-lg border border-line bg-white p-4 sm:grid-cols-2">
          <p className="flex items-center gap-2 text-sm text-ink-primary">
            <User className="size-4 shrink-0 text-brand" aria-hidden />
            <span className="text-ink-muted">Student:</span>
            <strong className="truncate font-semibold">{appointment.studentName}</strong>
          </p>
          <p className="flex items-center gap-2 text-sm text-ink-primary">
            <Clock className="size-4 shrink-0 text-brand" aria-hidden />
            <span className="text-ink-muted">Duration:</span>
            <strong className="font-semibold">30 min</strong>
          </p>
        </div>

        <AppointmentContextLinks appointment={appointment} />

        {appointment.consultationMode === 'CHAT' && appointment.status !== 'PENDING' && (
          <AppointmentChatPanel appointmentId={appointment.id} role="advisor"
            readOnly={['COMPLETED', 'NO_SHOW', 'CANCELLED'].includes(appointment.status)} />
        )}

        {(isAwaitingReport || isCompleted) && (
          <>
            <ConsultationReportForm appointmentId={appointment.id} consultationMode={appointment.consultationMode} />
            <AppointmentRatingForm appointmentId={appointment.id} role="advisor" />
          </>
        )}

        {isPending && appointment.consultationMode === 'MEET' && (
          <label className="flex flex-col gap-1.5 rounded-lg border border-line bg-white p-4 text-xs font-medium text-ink-secondary">
            Google Meet link <span className="text-ink-muted">Optional when Google Calendar is connected</span>
            <input
              value={meetingLink}
              onChange={(event) => onMeetingLinkChange(event.target.value)}
              type="url"
              placeholder="https://meet.google.com/..."
              className="h-9 rounded-md border border-line bg-white px-3 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
            {meetingLink.trim().length === 0 && <span className="text-[11px] text-amber-700">Google Calendar will create a link if connected; otherwise paste one.</span>}
          </label>
        )}
        {isPending && appointment.consultationMode === 'OFFLINE' && (
          <label className="flex flex-col gap-1.5 rounded-lg border border-line bg-white p-4 text-xs font-medium text-ink-secondary">
            Confirm meeting location
            <input
              value={location}
              onChange={(event) => onLocationChange(event.target.value)}
              maxLength={255}
              className="h-9 rounded-md border border-line bg-white px-3 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </label>
        )}

        <div className="rounded-lg border border-line bg-white p-4">
          <h3 className="text-sm font-semibold tracking-tight text-ink-primary">Booking reason</h3>
          <p className="mt-2 whitespace-pre-wrap rounded-md bg-surface-page px-4 py-3 text-sm text-ink-primary">
            {appointment.reason || 'No reason provided.'}
          </p>
        </div>

        {appointment.decisionNote && (
          <div className="rounded-lg border border-line bg-white p-4">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-ink-primary">
              <MessageSquareWarning className="size-4 text-brand" aria-hidden />
              Decision note
            </h3>
            <p className="mt-2 whitespace-pre-wrap rounded-md bg-brand-soft/60 px-4 py-3 text-sm text-brand-ink">
              {appointment.decisionNote}
            </p>
          </div>
        )}

        {(isCompleted || mode === 'complete' || mode === 'editSummary') && (
          <div className="rounded-lg border border-line bg-white p-4">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-ink-primary">
              <FileText className="size-4 text-brand" aria-hidden />
              Consultation summary
              {isCompleted && mode !== 'editSummary' && (
                <span className="ml-auto">
                  <StatusPill tone="neutral">Completed</StatusPill>
                </span>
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
                <textarea
                  id="consultation-summary"
                  rows={4}
                  value={summary}
                  onChange={(e) => onSummaryChange(e.target.value)}
                  onBlur={onTouch}
                  maxLength={1000}
                  placeholder="Record the advice given, the decisions made, and the next steps for the student..."
                  className="w-full resize-none rounded-md border border-line bg-white px-3 py-2 text-sm text-ink-primary outline-none placeholder:text-ink-subtle transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
                <p className={cn('text-[11px]', summaryMissing ? 'font-semibold text-red-600' : 'text-ink-subtle')}>
                  {summaryMissing
                    ? 'Please enter a summary before completing.'
                    : 'The student will see this summary in their history.'}
                </p>
              </div>
            ) : (
              <div className="mt-2">
                {appointment.consultationSummary ? (
                  <p className="whitespace-pre-wrap rounded-md bg-surface-page px-4 py-3 text-sm text-ink-secondary">
                    {appointment.consultationSummary}
                  </p>
                ) : (
                  <p className="rounded-md bg-surface-page px-4 py-3 text-sm text-ink-subtle">
                    There is no summary for this appointment yet.
                  </p>
                )}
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
              id="cancel-reason"
              rows={3}
              value={reason}
              onChange={(e) => onReasonChange(e.target.value)}
              onBlur={onTouch}
              maxLength={300}
              placeholder={
                mode === 'cancel'
                  ? 'Enter a reason so the student can reschedule proactively...'
                  : mode === 'noShow'
                    ? 'Enter the reason the student did not attend the advising session...'
                    : 'Let the student know why this request was not accepted...'
              }
              className="mt-2 w-full resize-none rounded-md border border-line bg-white px-3 py-2 text-sm text-ink-primary outline-none placeholder:text-ink-subtle transition-colors focus:border-red-400 focus:ring-1 focus:ring-red-400"
            />
            <p className={cn('mt-1 text-[11px]', reasonMissing ? 'font-semibold text-red-600' : 'text-ink-subtle')}>
              {reasonMissing ? 'A reason is required.' : 'The student will see this note.'}
            </p>
          </div>
        )}

        {isAccepted && mode === 'idle' && (
          <p className="rounded-md border border-dashed border-brand/30 bg-brand-soft/50 px-3 py-2 text-xs text-brand-ink">
            {APPOINTMENT_RESULT_UPDATE_ENABLED
              ? 'Accepted — you can cancel (with notice to the student), mark it completed with a summary, or mark a no-show with a reason.'
              : 'Accepted — you can cancel (with notice to the student). Recording the outcome (completed / no-show) is still being built.'}
          </p>
        )}
        {isPending && mode === 'idle' && (
          <p className="rounded-md border border-dashed border-brand/30 bg-brand-soft/50 px-3 py-2 text-xs text-brand-ink">
            Waiting for your response — accept to hold the slot, or decline with a clear reason.
          </p>
        )}
      </div>
    </div>
  );
}

/** Plain text that fits the summary field: AI answers may contain markdown. */
function toPlainSummary(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/^\s*\*\s+/gm, '- ')
    .trim()
    .slice(0, 1000);
}

/** Flow 4: turns the advisor's rough notes into a structured consultation summary. */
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
      className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line px-2 text-[11px] font-semibold text-ink-secondary transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
    >
      {busy ? <SpinnerGap className="size-3.5 animate-spin" aria-hidden /> : <Sparkle className="size-3.5" aria-hidden />}
      Structure with AI
    </button>
  );
}
