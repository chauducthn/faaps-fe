// Scrollable details and inline form body for the advisor appointment action modal.

import { ChatCenteredDots as MessageSquareWarning } from '@phosphor-icons/react';
import { ModalBody } from '@/shared/components/ui/ModalParts';
import type { AdvisorAppointment } from '../../types/appointment';
import type { ActionMode } from './types';
import { AppointmentContextLinks } from './AppointmentContextLinks';
import { AppointmentModalForms } from './AppointmentModalForms';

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
  bare?: boolean;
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
  bare = false,
}: AppointmentModalBodyProps) {
  const content = (
    <div className={bare ? 'space-y-2.5' : 'space-y-3.5'}>
      <AppointmentContextLinks appointment={appointment} />

      <div className={bare ? 'rounded-lg border border-line bg-white px-3.5 py-2.5' : 'rounded-lg border border-line bg-white p-4'}>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Booking reason</h3>
        <p
          className={
            bare
              ? 'mt-1 max-h-16 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-ink-primary'
              : 'mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-primary'
          }
        >
          {appointment.reason || 'No reason provided.'}
        </p>
        {appointment.decisionNote && (
          <div className="mt-3 border-t border-line-soft pt-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              <MessageSquareWarning className="size-3.5 text-brand" aria-hidden />
              Decision note
            </p>
            <p className="mt-1.5 whitespace-pre-wrap rounded-md bg-brand-soft/60 px-3 py-2 text-sm text-brand-ink">
              {appointment.decisionNote}
            </p>
          </div>
        )}
      </div>

      <AppointmentModalForms
        appointment={appointment}
        mode={mode}
        reason={reason}
        onReasonChange={onReasonChange}
        summary={summary}
        onSummaryChange={onSummaryChange}
        meetingLink={meetingLink}
        onMeetingLinkChange={onMeetingLinkChange}
        location={location}
        onLocationChange={onLocationChange}
        onTouch={onTouch}
        reasonMissing={reasonMissing}
        summaryMissing={summaryMissing}
      />
    </div>
  );

  if (bare) return content;
  return <ModalBody className="bg-surface-page">{content}</ModalBody>;
}
