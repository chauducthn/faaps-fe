// Unified session workspace showing Appointment details and Appointment chat together in one single area.

import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import {
  studentPaneClass,
  studentPaneHeaderClass,
  studentPaneScrollClass,
} from '@/shared/components/learning/studentStyles';
import { AppointmentChatPanel } from '../../appointment/components/chat/AppointmentChatPanel';
import { AppointmentRatingForm, StudentAppointmentReport } from '../../appointment/components/feedback/AppointmentFeedback';
import { useStudentAppointmentDetail } from '../../appointment/hooks/queries/useAppointmentQueries';
import { getChatWindowState } from '../../appointment/utils/chatWindow';
import type { BookedAppointment } from '../../appointment/types/appointment';
import { AppointmentDetailsSidebar } from './AppointmentDetailsSidebar';
import { AppointmentSessionHeader } from './AppointmentSessionHeader';
import { AppointmentSessionProgress } from './AppointmentSessionProgress';
import {
  getUpcomingSessionNotice,
  isAppointmentLive,
  UPCOMING_SESSION_STATUSES,
} from './appointmentSessionHelpers';

export { AppointmentDetailsSidebar } from './AppointmentDetailsSidebar';

// Columns still scroll on short screens, just without a visible scrollbar track.
const hiddenScrollbarClass = '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden';
// Left rail of the split layout: stacks on top below lg, fixed width beside the main column from lg.
const railClass = 'shrink-0 space-y-3 border-b border-line-soft bg-surface-page/40 lg:flex-none lg:border-b-0 lg:border-r';
export {
  findDueAppointment,
  findNextUpcomingAppointment,
  isAppointmentLive,
  isHistoryAppointment,
} from './appointmentSessionHelpers';

/** Unified single-area workspace: Appointment details + Chat (side-by-side) + Report/Rating. */
export function ActiveSessionPane({
  appointmentId,
  appointment,
  isLive,
  nowMs = Date.now(),
  headerRight,
}: {
  appointmentId: string;
  appointment?: BookedAppointment | null;
  isLive: boolean;
  nowMs?: number;
  headerRight?: ReactNode;
}) {
  const detailQuery = useStudentAppointmentDetail(appointmentId);
  const item = detailQuery.data ?? appointment ?? null;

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
        <div className={cn(studentPaneHeaderClass, 'flex-wrap gap-2 px-0 pt-0')}>
          <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Appointment details</h2>
          {headerRight}
        </div>
        <InlineAlert tone="error" role="alert">
          Unable to load this appointment. Please try again.
        </InlineAlert>
      </div>
    );
  }

  const live = isLive || (!appointment && isAppointmentLive(item, nowMs));
  const mode = item.consultationMode?.toUpperCase() ?? null;
  const isChatMode = mode === 'CHAT';
  const chatState = isChatMode ? getChatWindowState(item, nowMs) : null;
  const startMs = new Date(item.startTime).getTime();
  const hasStarted = !Number.isNaN(startMs) && nowMs >= startMs;
  const feedbackUnlocked =
    ['AWAITING_REPORT', 'COMPLETED'].includes(item.status) ||
    (item.status === 'ACCEPTED' && hasStarted);
  const showFeedbackSection = ['PENDING', 'ACCEPTED', 'AWAITING_REPORT', 'COMPLETED'].includes(item.status);
  // Once accepted, the Locked badge alone says enough; only pending needs the extra "advisor confirms" hint.
  const ratingDisabledReason =
    item.status === 'PENDING' ? 'Available after advisor confirms and the session starts.' : null;
  const showUpcomingNotice =
    !isChatMode &&
    (item.status === 'PENDING' ||
      live ||
      (UPCOMING_SESSION_STATUSES.has(String(item.status)) && new Date(item.endTime).getTime() >= nowMs));
  const upcomingNotice = showUpcomingNotice ? getUpcomingSessionNotice(item, mode, live) : null;

  const canRate = new Date(item.endTime).getTime() + 7 * 86400000 >= nowMs;
  const notice = upcomingNotice && (
    <div className="rounded-lg border border-dashed border-line bg-surface-page/70 px-3 py-2.5">
      <p className="text-xs font-semibold text-ink-primary">{upcomingNotice.heading}</p>
      <p className="mt-0.5 text-xs text-ink-muted">{upcomingNotice.body}</p>
    </div>
  );
  const details = (
    <>
      <AppointmentDetailsSidebar appointmentId={item.id} appointment={item} embedded />
      {showFeedbackSection && (
        <div className="space-y-3">
          {feedbackUnlocked && <StudentAppointmentReport appointmentId={item.id} />}
          {canRate && (
            <AppointmentRatingForm
              appointmentId={item.id}
              role="student"
              disabled={!feedbackUnlocked}
              disabledReason={ratingDisabledReason}
            />
          )}
        </div>
      )}
    </>
  );
  const progress = <AppointmentSessionProgress item={item} nowMs={nowMs} />;

  return (
    <div className={cn(studentPaneClass, 'flex min-h-0 flex-1 flex-col overflow-hidden')}>
      <AppointmentSessionHeader item={item} headerRight={headerRight} />

      {isChatMode && chatState ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
          <aside
            aria-label="Session brief"
            className={cn(studentPaneScrollClass, hiddenScrollbarClass, railClass, 'max-h-56 p-3.5 lg:max-h-none lg:w-[320px]')}
          >
            {progress}
            {details}
          </aside>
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
        </div>
      ) : (
        // Meet / in person: the timeline sits in a rail beside the details, so the pane fits without scrolling.
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
          <aside
            aria-label="Session progress"
            className={cn(studentPaneScrollClass, hiddenScrollbarClass, railClass, 'p-4 lg:w-[300px]')}
          >
            {progress}
            {notice}
          </aside>
          <div className={cn(studentPaneScrollClass, hiddenScrollbarClass, 'p-4')}>
            <div className="mx-auto w-full max-w-2xl space-y-4">{details}</div>
          </div>
        </div>
      )}
    </div>
  );
}
