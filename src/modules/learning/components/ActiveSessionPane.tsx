// Embedded session workspace (center) for the student booking page.

import { useEffect, useState } from 'react';
import { ChatCircle, ClipboardText } from '@phosphor-icons/react';
import { formatIsoDay, formatIsoTime } from '@/shared/lib/appointmentDate';
import { cn } from '@/shared/lib/utils';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import {
  studentPaneClass,
  studentPaneHeaderClass,
  studentPaneScrollClass,
  studentSegmentClass,
  studentSegmentListClass,
} from '@/shared/components/learning/studentStyles';
import { BookingStatusBadge } from '../../appointment/components/AppointmentBits';
import { AppointmentChatPanel } from '../../appointment/components/chat/AppointmentChatPanel';
import { AppointmentRatingForm, StudentAppointmentReport } from '../../appointment/components/feedback/AppointmentFeedback';
import { useStudentAppointmentDetail } from '../../appointment/hooks/queries/useAppointmentQueries';
import { getChatWindowState } from '../../appointment/utils/chatWindow';
import type { BookedAppointment } from '../../appointment/types/appointment';
import {
  getUpcomingSessionNotice,
  isAppointmentLive,
  isHistoryAppointment,
  UPCOMING_SESSION_STATUSES,
} from './appointmentSessionHelpers';

export { AppointmentDetailsSidebar } from './AppointmentDetailsSidebar';
export {
  findDueAppointment,
  findNextUpcomingAppointment,
  isAppointmentLive,
  isHistoryAppointment,
} from './appointmentSessionHelpers';

/** Center-column workspace for the selected appointment: chat window, live join/status card, report & rating. */
export function ActiveSessionPane({
  appointmentId,
  appointment,
  isLive,
  nowMs = Date.now(),
}: {
  appointmentId: string;
  appointment?: BookedAppointment | null;
  isLive: boolean;
  nowMs?: number;
}) {
  const detailQuery = useStudentAppointmentDetail(appointmentId);
  const item = detailQuery.data ?? appointment ?? null;
  const [showHistoryChat, setShowHistoryChat] = useState(false);

  useEffect(() => {
    setShowHistoryChat(false);
  }, [appointmentId]);

  if (!item && detailQuery.isLoading) {
    return (
      <div className={cn(studentPaneClass, 'flex min-h-0 flex-1 flex-col gap-3 p-4')} aria-hidden>
        <div className="h-10 w-1/2 animate-pulse rounded-md bg-line-soft" />
        <div className="min-h-0 flex-1 animate-pulse rounded-lg bg-line-soft" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className={cn(studentPaneClass, 'flex min-h-0 flex-1 flex-col gap-3 p-4')}>
        <InlineAlert tone="error" role="alert">
          Unable to load this appointment. Please try again.
        </InlineAlert>
      </div>
    );
  }

  const live = isLive || (!appointment && isAppointmentLive(item, nowMs));
  const history = isHistoryAppointment(item, nowMs);
  const mode = item.consultationMode?.toUpperCase() ?? null;
  const isChatMode = mode === 'CHAT';
  const chatState = isChatMode ? getChatWindowState(item, nowMs) : null;
  const hasFeedback = ['AWAITING_REPORT', 'COMPLETED'].includes(item.status);
  const canToggleHistoryChat = Boolean(history && isChatMode && chatState);
  const showUpcomingNotice =
    !isChatMode &&
    (item.status === 'PENDING' ||
      live ||
      (UPCOMING_SESSION_STATUSES.has(String(item.status)) && new Date(item.endTime).getTime() >= nowMs));

  if (isChatMode && chatState && !history && !hasFeedback) {
    return (
      <AppointmentChatPanel
        appointmentId={item.id}
        role="student"
        readOnly={chatState.readOnly}
        disabled={!chatState.enabled}
        disabledReason={chatState.reason}
        className="min-h-0 flex-1"
      />
    );
  }

  const title = live
    ? 'Active advising session'
    : isChatMode
      ? showHistoryChat
        ? 'Session chat history'
        : hasFeedback
          ? 'Session follow-up'
          : 'Chat session'
      : mode === 'MEET'
        ? 'Google Meet session'
        : 'In-person session';

  return (
    <div className={cn(studentPaneClass, 'flex min-h-0 flex-1 flex-col overflow-hidden')}>
      <div className={cn(studentPaneHeaderClass, 'flex-wrap gap-2')}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-ink-primary">{title}</h2>
            <BookingStatusBadge status={item.status} startTime={item.startTime} endTime={item.endTime} />
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {item.advisorName} · {formatIsoDay(item.startTime)} · {formatIsoTime(item.startTime)} –{' '}
            {formatIsoTime(item.endTime)}
          </p>
        </div>
        {canToggleHistoryChat && (
          <div className={cn(studentSegmentListClass, 'h-8 shrink-0')} role="tablist" aria-label="Session view">
            <button
              type="button"
              role="tab"
              aria-selected={!showHistoryChat}
              onClick={() => setShowHistoryChat(false)}
              className={cn(studentSegmentClass(!showHistoryChat), 'gap-1.5 px-2.5 text-xs')}
            >
              <ClipboardText className="size-3.5" aria-hidden />
              {hasFeedback ? 'Summary' : 'Overview'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={showHistoryChat}
              onClick={() => setShowHistoryChat(true)}
              className={cn(studentSegmentClass(showHistoryChat), 'gap-1.5 px-2.5 text-xs')}
            >
              <ChatCircle className="size-3.5" aria-hidden />
              Chat
            </button>
          </div>
        )}
      </div>

      {canToggleHistoryChat && showHistoryChat && chatState ? (
        <div className="flex min-h-0 flex-1 flex-col p-3">
          <AppointmentChatPanel
            appointmentId={item.id}
            role="student"
            readOnly={chatState.readOnly}
            disabled={!chatState.enabled}
            disabledReason={chatState.reason}
            className="min-h-0 flex-1"
          />
        </div>
      ) : (
        <div className={cn(studentPaneScrollClass, 'min-h-0 flex-1 space-y-3 p-4')}>
          {hasFeedback && (
            <div className="space-y-3">
              <StudentAppointmentReport appointmentId={item.id} />
              {new Date(item.endTime).getTime() + 7 * 86400000 >= nowMs && (
                <AppointmentRatingForm appointmentId={item.id} role="student" />
              )}
            </div>
          )}

          {showUpcomingNotice && (() => {
            const notice = getUpcomingSessionNotice(item, mode, live);
            return (
              <div className="rounded-lg border border-dashed border-line bg-surface-page/70 p-5 text-center">
                <p className="text-[13px] font-semibold text-ink-primary">{notice.heading}</p>
                <p className="mt-1 text-xs text-ink-muted">{notice.body}</p>
              </div>
            );
          })()}

          {!hasFeedback && !showUpcomingNotice && (
            <div className="rounded-lg border border-dashed border-line bg-surface-page/70 p-5 text-center">
              <p className="text-[13px] font-semibold text-ink-primary">This appointment is closed</p>
              <p className="mt-1 text-xs text-ink-muted">
                {canToggleHistoryChat
                  ? 'Review the details in the left panel, or switch to the Chat tab above to read past messages.'
                  : 'Review the details and notes in the left panel, or switch to Book appointment to schedule a new session.'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
