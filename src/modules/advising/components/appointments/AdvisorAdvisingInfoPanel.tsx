// Inline Advising Info panel rendered in the left column of AppointmentsTab when toggled from Calendar.
// Mirrors BookAppointment's View details: shows live chat (for CHAT mode) or agenda/links.

import { useMemo, type ReactNode } from 'react';
import { ArrowSquareOut } from '@phosphor-icons/react';
import { useAdvisorAppointmentDetail } from '../../../appointment/hooks/queries/useAppointmentQueries';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { BookingStatusBadge } from '../../../appointment/components/AppointmentBits';
import { AppointmentChatPanel } from '../../../appointment/components/chat/AppointmentChatPanel';
import { getChatWindowState } from '../../../appointment/utils/chatWindow';
import { AppointmentContextLinks } from '../../../appointment/components/action-modal/AppointmentContextLinks';

interface Props {
  appointment: AdvisorAppointment;
  headerToggle?: ReactNode;
  onOpenModal: () => void;
}

export function AdvisorAdvisingInfoPanel({ appointment, headerToggle, onOpenModal }: Props) {
  const detailQuery = useAdvisorAppointmentDetail(appointment.id);
  const shown = useMemo(() => detailQuery.data ?? appointment, [detailQuery.data, appointment]);

  const consultMode = shown.consultationMode?.toUpperCase() ?? null;
  const showChat = consultMode === 'CHAT' && shown.status !== 'PENDING';
  const chatWindow = getChatWindowState(shown, Date.now());

  return (
    <section className="flex min-h-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs xl:min-h-0">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-surface-page/50 px-4 py-2">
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
          {headerToggle}
          <button
            type="button"
            onClick={onOpenModal}
            className={
              'inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-line bg-white px-2.5 text-xs ' +
              'font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary'
            }
          >
            Full details
            <ArrowSquareOut className="size-3.5" aria-hidden />
          </button>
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
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-surface-sunken p-4">
          <AppointmentContextLinks appointment={shown} />
          <div className="rounded-lg border border-line bg-white p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Booking reason</p>
            <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-ink-primary">
              {shown.reason || 'No reason provided.'}
            </p>
            {shown.decisionNote ? (
              <p className="mt-2.5 rounded-md bg-brand-soft/60 px-3 py-2 text-xs text-brand-ink">
                {shown.decisionNote}
              </p>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
