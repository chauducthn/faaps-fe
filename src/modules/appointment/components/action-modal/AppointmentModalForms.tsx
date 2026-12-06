// Inline action forms (Meet link, Offline location, read-only consultation summary, Reason)
// for the advisor appointment action modal.

import { FileText } from '@phosphor-icons/react';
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
  location: string;
  onLocationChange: (value: string) => void;
  meetingLink: string;
  onMeetingLinkChange: (value: string) => void;
  /** Set after the backend answered 409 MEET_LINK_REQUIRED: no Google Calendar to create the link. */
  meetLinkRequired: boolean;
  meetLinkError: string | null;
  onTouch: () => void;
  reasonMissing: boolean;
}

export function AppointmentModalForms({
  appointment, mode, reason, onReasonChange,
  location, onLocationChange,
  meetingLink, onMeetingLinkChange, meetLinkRequired, meetLinkError,
  onTouch, reasonMissing,
}: AppointmentModalFormsProps) {
  const isPending = appointment.status === 'PENDING';
  const isCompleted = appointment.status === 'COMPLETED';
  const reasonLabel =
    mode === 'cancel' ? 'Reason for cancelling' : mode === 'noShow' ? 'Reason for no-show' : 'Reason for declining';

  return (
    <>
      {isPending && appointment.consultationMode === 'OFFLINE' && (
        <label className="flex flex-col gap-1.5 rounded-lg border border-line bg-white p-4 text-xs font-medium text-ink-secondary">
          Confirm meeting location
          <input value={location} onChange={(e) => onLocationChange(e.target.value)} maxLength={255}
            placeholder="e.g. Room 204, Alpha Building" className={INPUT_CLASS} />
        </label>
      )}

      {isPending && appointment.consultationMode === 'MEET' && mode === 'idle' && (
        <div
          className={cn(
            'rounded-lg border bg-white p-4',
            meetLinkRequired ? 'border-amber-300 bg-amber-50/40' : 'border-line',
          )}
        >
          <label htmlFor="meet-link" className="text-xs font-medium text-ink-secondary">
            Google Meet link {meetLinkRequired && <span className="text-red-500">*</span>}
          </label>
          <input
            id="meet-link" type="url" inputMode="url" value={meetingLink}
            onChange={(e) => onMeetingLinkChange(e.target.value)} maxLength={500}
            placeholder="https://meet.google.com/abc-defg-hij"
            aria-invalid={!!meetLinkError}
            className={cn(INPUT_CLASS, 'mt-2 w-full', meetLinkError && 'border-red-400 focus:border-red-400 focus:ring-red-400/20')}
          />
          <p className={cn('mt-1 text-[11px]', meetLinkError ? 'font-semibold text-red-600' : 'text-ink-subtle')}>
            {meetLinkError
              ?? (meetLinkRequired
                ? 'Google Calendar is not connected, so a Meet link could not be created automatically. Paste one, then accept again.'
                : 'Optional. Leave empty to create a Google Meet link automatically (requires Google Calendar).')}
          </p>
        </div>
      )}

      {isCompleted && (
        <div className="rounded-lg border border-line bg-white p-4">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-ink-primary">
            <FileText className="size-4 text-ink-subtle" aria-hidden />
            Consultation summary
            <span className="ml-auto"><StatusPill tone="neutral">Completed</StatusPill></span>
          </h3>
          {/* Editing lives in the Report & Rating tab, the single place where the report is written. */}
          <p className={cn('mt-2 rounded-md bg-surface-page px-3.5 py-2.5 text-sm',
            appointment.consultationSummary ? 'whitespace-pre-wrap text-ink-secondary' : 'text-ink-subtle')}>
            {appointment.consultationSummary || 'There is no summary for this appointment yet.'}
          </p>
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
