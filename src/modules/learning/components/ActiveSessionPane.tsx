// Embedded session workspace (center) and appointment details sidebar (left) for the student booking page.

import type { ReactNode } from 'react';
import {
  ArrowSquareOut,
  CalendarBlank,
  ChatCircle,
  Clock,
  MapPin,
  User,
  VideoCamera,
} from '@phosphor-icons/react';
import { formatIsoDay, formatIsoTime, slotDurationMinutes } from '@/shared/lib/appointmentDate';
import { cn } from '@/shared/lib/utils';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import {
  studentPaneClass,
  studentPaneHeaderClass,
  studentPaneScrollClass,
} from '@/shared/components/learning/studentStyles';
import { BookingStatusBadge } from '../../appointment/components/AppointmentBits';
import { AppointmentChatPanel } from '../../appointment/components/chat/AppointmentChatPanel';
import { AppointmentRatingForm, StudentAppointmentReport } from '../../appointment/components/feedback/AppointmentFeedback';
import { useStudentAppointmentDetail } from '../../appointment/hooks/queries/useAppointmentQueries';
import { getChatWindowState } from '../../appointment/utils/chatWindow';
import type { BookedAppointment } from '../../appointment/types/appointment';

const DUE_LEAD_MS = 15 * 60_000;
const LIVE_STATUSES = new Set(['ACCEPTED', 'SCHEDULED', 'IN_PROGRESS']);
const UPCOMING_STATUSES = new Set(['PENDING', 'ACCEPTED', 'SCHEDULED', 'IN_PROGRESS']);

/** Returns true when a confirmed appointment is in progress or within 15 minutes of starting. */
export function isAppointmentLive(
  appointment: BookedAppointment | null | undefined,
  nowMs: number,
): boolean {
  if (!appointment) return false;
  const status = String(appointment.status);
  if (!LIVE_STATUSES.has(status)) return false;
  if (status === 'IN_PROGRESS') return true;
  const startMs = new Date(appointment.startTime).getTime();
  const endMs = new Date(appointment.endTime).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;
  return nowMs >= startMs - DUE_LEAD_MS && nowMs <= endMs;
}

/**
 * Returns the earliest confirmed appointment currently due or in progress
 * (from 15 minutes before startTime until endTime, or already IN_PROGRESS).
 */
export function findDueAppointment(
  appointments: BookedAppointment[] | undefined,
  nowMs: number,
): BookedAppointment | null {
  if (!appointments?.length) return null;
  const due = appointments.filter((item) => isAppointmentLive(item, nowMs));
  due.sort((a, b) => a.startTime.localeCompare(b.startTime));
  return due[0] ?? null;
}

/** Returns the nearest upcoming appointment (PENDING/ACCEPTED/etc.) for the View details tab when nothing is due yet. */
export function findNextUpcomingAppointment(
  appointments: BookedAppointment[] | undefined,
  nowMs: number,
): BookedAppointment | null {
  if (!appointments?.length) return null;
  const upcoming = appointments.filter((item) => {
    if (!UPCOMING_STATUSES.has(String(item.status))) return false;
    const endMs = new Date(item.endTime).getTime();
    return !Number.isNaN(endMs) && endMs >= nowMs;
  });
  upcoming.sort((a, b) => a.startTime.localeCompare(b.startTime));
  return upcoming[0] ?? null;
}

function DetailRow({
  icon,
  label,
  value,
  tone = 'neutral',
}: {
  icon: ReactNode;
  label: string;
  value: string;
  tone?: 'brand' | 'neutral';
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 bg-surface-page px-3 py-2.5">
      <span
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-md ring-1 ring-inset [&_svg]:size-3.5',
          tone === 'brand'
            ? 'bg-brand-soft text-brand ring-brand/20'
            : 'bg-white text-ink-secondary ring-line',
        )}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">{label}</p>
        <p className="mt-0.5 truncate text-xs font-semibold tabular-nums text-ink-primary">{value}</p>
      </div>
    </div>
  );
}

/** Left-column panel showing appointment metadata, agenda, advisor note, and summary. */
export function AppointmentDetailsSidebar({
  appointmentId,
  appointment,
  className,
}: {
  appointmentId: string;
  appointment?: BookedAppointment | null;
  className?: string;
}) {
  const detailQuery = useStudentAppointmentDetail(appointmentId);
  const item = detailQuery.data ?? appointment ?? null;

  if (!item && detailQuery.isLoading) {
    return (
      <section className={cn(studentPaneClass, className)} aria-hidden>
        <div className={studentPaneHeaderClass}>
          <div className="h-4 w-32 animate-pulse rounded bg-line-soft" />
        </div>
        <div className="space-y-2.5 p-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-md bg-line-soft" />
          ))}
        </div>
      </section>
    );
  }

  if (!item) {
    return (
      <section className={cn(studentPaneClass, className)}>
        <div className={studentPaneHeaderClass}>
          <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Appointment details</h2>
        </div>
        <div className="p-3">
          <InlineAlert tone="error" role="alert">
            Unable to load this appointment. Please try again.
          </InlineAlert>
        </div>
      </section>
    );
  }

  const minutes = slotDurationMinutes(item.startTime, item.endTime);
  const mode = item.consultationMode?.toUpperCase() ?? null;
  const formatLabel = mode === 'OFFLINE' ? 'In person' : mode === 'MEET' ? 'Google Meet' : mode === 'CHAT' ? 'Chat' : '—';
  const FormatIcon = mode === 'OFFLINE' ? MapPin : mode === 'MEET' ? VideoCamera : ChatCircle;

  return (
    <section className={cn(studentPaneClass, className)}>
      <div className={cn(studentPaneHeaderClass, 'flex-wrap gap-2')}>
        <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Appointment details</h2>
        <BookingStatusBadge status={item.status} />
      </div>

      <div className={cn(studentPaneScrollClass, 'space-y-3 p-3')}>
        <div className="divide-y divide-line overflow-hidden rounded-lg border border-line">
          <DetailRow icon={<User aria-hidden />} label="Advisor" value={item.advisorName} tone="brand" />
          <DetailRow icon={<CalendarBlank aria-hidden />} label="Date" value={formatIsoDay(item.startTime)} />
          <DetailRow
            icon={<Clock aria-hidden />}
            label={minutes ? `Time · ${minutes}m` : 'Time'}
            value={`${formatIsoTime(item.startTime)} – ${formatIsoTime(item.endTime)}`}
          />
          <DetailRow icon={<FormatIcon aria-hidden />} label="Format" value={formatLabel} />
        </div>

        {(item.meetingLink || item.location) && (
          <div className="space-y-2 rounded-lg border border-line bg-surface-page p-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
                {item.meetingLink ? <VideoCamera className="size-3.5" aria-hidden /> : <MapPin className="size-3.5" aria-hidden />}
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                  {item.meetingLink ? 'Online meeting link' : 'Meeting location'}
                </p>
                <p className="truncate text-xs font-medium text-ink-primary">
                  {item.meetingLink ?? item.location}
                </p>
              </div>
            </div>
            {item.meetingLink && (
              <a
                href={item.meetingLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-brand px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
              >
                Join Meet <ArrowSquareOut className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
        )}

        {item.reason && (
          <section className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Consultation agenda
            </p>
            <p className="whitespace-pre-wrap rounded-lg border border-line bg-surface-page p-2.5 text-xs leading-relaxed text-ink-primary">
              {item.reason}
            </p>
          </section>
        )}

        {item.decisionNote && (
          <section className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Advisor note</p>
            <p className="whitespace-pre-wrap rounded-lg border border-line bg-surface-page p-2.5 text-xs leading-relaxed text-ink-primary">
              {item.decisionNote}
            </p>
          </section>
        )}

        {item.consultationSummary && (
          <section className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Consultation summary
            </p>
            <p className="whitespace-pre-wrap rounded-lg border border-brand/25 bg-brand-soft/50 p-2.5 text-xs leading-relaxed text-ink-primary">
              {item.consultationSummary}
            </p>
          </section>
        )}
      </div>
    </section>
  );
}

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
  const mode = item.consultationMode?.toUpperCase() ?? null;
  const isChatMode = mode === 'CHAT';
  const chatState = isChatMode ? getChatWindowState(item, nowMs) : null;
  const hasFeedback = ['AWAITING_REPORT', 'COMPLETED'].includes(item.status);
  const showUpcomingNotice =
    !isChatMode &&
    (item.status === 'PENDING' ||
      live ||
      (UPCOMING_STATUSES.has(String(item.status)) && new Date(item.endTime).getTime() >= nowMs));

  if (isChatMode && chatState && !hasFeedback) {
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

  return (
    <div className={cn(studentPaneClass, 'flex min-h-0 flex-1 flex-col overflow-hidden')}>
      <div className={cn(studentPaneHeaderClass, 'flex-wrap gap-2')}>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-ink-primary">
            {live
              ? 'Active advising session'
              : isChatMode
                ? 'Session chat & follow-up'
                : mode === 'MEET'
                  ? 'Google Meet session'
                  : 'In-person session'}
          </h2>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {item.advisorName} · {formatIsoDay(item.startTime)} · {formatIsoTime(item.startTime)} – {formatIsoTime(item.endTime)}
          </p>
        </div>
        <BookingStatusBadge status={item.status} />
      </div>

      <div className={cn(studentPaneScrollClass, 'min-h-0 flex-1 space-y-3 p-4')}>
        {isChatMode && chatState && (
          <AppointmentChatPanel
            appointmentId={item.id}
            role="student"
            readOnly={chatState.readOnly}
            disabled={!chatState.enabled}
            disabledReason={chatState.reason}
            className="h-80 shrink-0"
          />
        )}

        {hasFeedback && (
          <div className="space-y-3">
            <StudentAppointmentReport appointmentId={item.id} />
            {new Date(item.endTime).getTime() + 7 * 86400000 >= nowMs && (
              <AppointmentRatingForm appointmentId={item.id} role="student" />
            )}
          </div>
        )}

        {showUpcomingNotice && (
          <div className="rounded-lg border border-dashed border-line bg-surface-page/70 p-5 text-center">
            <p className="text-[13px] font-semibold text-ink-primary">
              {item.status === 'PENDING'
                ? 'Waiting for advisor confirmation'
                : live
                  ? mode === 'MEET'
                    ? 'Ready to join your Google Meet session'
                    : 'In-person advising session'
                  : 'Session has not started yet'}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {item.status === 'PENDING'
                ? 'Your advisor will review and confirm this booking. Live session access unlocks once confirmed and within 15 minutes of start time.'
                : live
                  ? mode === 'MEET'
                    ? item.meetingLink
                      ? 'Use the Join Meet button in the appointment details panel to enter the video call.'
                      : 'Your advisor has not attached a meeting link yet.'
                    : item.location
                      ? `Meet your advisor at ${item.location}.`
                      : 'Check with your advisor for the exact room or location.'
                  : `Live session controls unlock 15 minutes before ${formatIsoDay(item.startTime)} at ${formatIsoTime(item.startTime)}.`}
            </p>
          </div>
        )}

        {!isChatMode && !hasFeedback && !showUpcomingNotice && (
          <div className="rounded-lg border border-dashed border-line bg-surface-page/70 p-5 text-center">
            <p className="text-[13px] font-semibold text-ink-primary">This appointment is closed</p>
            <p className="mt-1 text-xs text-ink-muted">
              Review the details and notes in the left panel, or switch to Book appointment to schedule a new session.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
