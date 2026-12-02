// Inline Advising Info panel rendered in the left column of AppointmentsTab when toggled from Calendar.
// Shows live chat (for CHAT mode) or the Meet / in-person session body (AdvisorSessionInfoBody).

import { useMemo, useState, type ReactNode } from 'react';
import { ArrowSquareOut } from '@phosphor-icons/react';
import { useAdvisorAppointmentDetail } from '../../../appointment/hooks/queries/useAppointmentQueries';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { BookingStatusBadge } from '../../../appointment/components/AppointmentBits';
import { AppointmentChatPanel } from '../../../appointment/components/chat/AppointmentChatPanel';
import { getChatWindowState } from '../../../appointment/utils/chatWindow';
import { AppointmentActionModal } from '../../../appointment/components/AppointmentActionModal';
import { AdvisorSessionInfoBody } from './AdvisorSessionInfoBody';

interface Props {
  appointment: AdvisorAppointment;
  headerToggle?: ReactNode;
  onOpenModal: () => void;
}

export function AdvisorAdvisingInfoPanel({ appointment, headerToggle, onOpenModal }: Props) {
  const detailQuery = useAdvisorAppointmentDetail(appointment.id);
  const shown = useMemo(() => detailQuery.data ?? appointment, [detailQuery.data, appointment]);
  const [reportOpen, setReportOpen] = useState(false);

  const consultMode = shown.consultationMode?.toUpperCase() ?? null;
  const showChat = consultMode === 'CHAT' && shown.status !== 'PENDING';
  const chatWindow = getChatWindowState(shown, Date.now());

  return (
    <section className="flex min-h-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs xl:min-h-0">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 pb-3 pt-4">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate text-sm font-semibold tracking-tight text-ink-primary">{shown.studentName || '—'}</h2>
          {shown.studentCode ? (
            <span className="shrink-0 rounded-sm bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-secondary ring-1 ring-line">
              {shown.studentCode}
            </span>
          ) : null}
          <BookingStatusBadge status={shown.status} startTime={shown.startTime} endTime={shown.endTime} />
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenModal}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary"
          >
            Full details
            <ArrowSquareOut className="size-3.5" aria-hidden />
          </button>
          {headerToggle}
        </div>
      </header>

      {showChat ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-3">
          <AppointmentChatPanel
            appointmentId={shown.id}
            role="advisor"
            readOnly={chatWindow.readOnly}
            disabled={!chatWindow.enabled}
            disabledReason={chatWindow.reason}
            className="min-h-0 flex-1"
            onEndSession={() => setReportOpen(true)}
          />
        </div>
      ) : (
        <AdvisorSessionInfoBody shown={shown} onOpenModal={onOpenModal} onOpenReport={() => setReportOpen(true)} />
      )}

      <AppointmentActionModal
        appointment={reportOpen ? shown : null}
        initialTab="report"
        onClose={() => setReportOpen(false)}
      />
    </section>
  );
}
