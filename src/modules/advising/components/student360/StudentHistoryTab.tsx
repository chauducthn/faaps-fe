// src/modules/advising/components/student360/StudentHistoryTab.tsx
// The "Advising History" tab of the Student 360 modal: every advising request
// of this student, filtered client-side from the advisor request endpoint.
// The file also exports the appointments list used by the "Appointments" tab.

import { useState } from 'react';
import {
  CalendarBlank as CalendarDays,
  Clock as Clock3,
  FileText,
  ChatCenteredDots as MessageSquareWarning,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { RequestStatusBadge } from '../RequestStatusBadge';
import { BookingStatusBadge } from '../../../appointment/components/AppointmentBits';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { Pagination } from '@/modules/management/components/Pagination';
import { formatIsoDay, formatIsoTime } from '../../../../shared/lib/appointmentDate';
import type { AdvisingRequest } from '../../types/advising';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';

interface HistoryProps {
  history: AdvisingRequest[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export default function StudentHistoryTab({ history, isLoading, isError, onRetry }: HistoryProps) {
  return (
    <div className="space-y-3">
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-line bg-white p-4">
              <div className="h-5 w-24 animate-pulse rounded-md bg-surface-page" />
              <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-surface-page" />
              <div className="mt-2 h-3 w-full animate-pulse rounded bg-surface-page" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <InlineAlert tone="error" role="alert">
          Could not load advising history.{' '}
          <button type="button" onClick={onRetry} className="font-semibold underline">
            Retry
          </button>
        </InlineAlert>
      ) : history.length === 0 ? (
        <p className="rounded-lg border border-line bg-white p-8 text-center text-sm text-ink-muted">
          No advising requests from this student yet.
        </p>
      ) : (
        history.map((r) => (
          <article key={r.id} className="rounded-lg border border-line bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RequestStatusBadge status={r.status} />
              <span className="text-xs text-ink-subtle">
                {new Date(r.createdAt).toLocaleDateString('vi-VN')}
              </span>
            </div>
            <h4 className="mt-2 text-sm font-semibold tracking-tight text-ink-primary">{r.title}</h4>
            <p className="mt-1 line-clamp-2 text-[13px] text-ink-secondary">{r.description}</p>
            <p className="mt-2 text-xs font-medium text-ink-muted">
              Type: <span className="text-ink-secondary">{r.requestType}</span>
            </p>
            {r.resolutionSummary && (
              <p className="mt-2 rounded-md bg-emerald-50 px-3 py-2 text-[13px] text-emerald-900">
                {r.resolutionSummary}
              </p>
            )}
          </article>
        ))
      )}
    </div>
  );
}

/* ---------- Appointments tab (same file: the other "history" surface) ---------- */

interface AppointmentsProps {
  appointments: AdvisorAppointment[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

const APPT_PAGE_SIZE = 6;

const APPT_ACCENT: Record<AdvisorAppointment['status'], string> = {
  PENDING: 'border-l-amber-400',
  ACCEPTED: 'border-l-emerald-500',
  AWAITING_REPORT: 'border-l-amber-400',
  COMPLETED: 'border-l-emerald-500',
  REJECTED: 'border-l-red-500',
  NO_SHOW: 'border-l-red-500',
  CANCELLED: 'border-l-ink-subtle/50',
  EXPIRED: 'border-l-ink-subtle/50',
};

export function StudentAppointmentsTab({ appointments, isLoading, isError, onRetry }: AppointmentsProps) {
  const [page, setPage] = useState(0);
  const paged = appointments.slice(page * APPT_PAGE_SIZE, page * APPT_PAGE_SIZE + APPT_PAGE_SIZE);

  if (isLoading) {
    return (
      <div className="grid gap-3 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-lg border border-line bg-white" />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <InlineAlert tone="error" role="alert">
        Could not load appointments.{' '}
        <button type="button" onClick={onRetry} className="font-semibold underline">
          Retry
        </button>
      </InlineAlert>
    );
  }
  if (appointments.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg border border-line bg-white p-8 text-center">
        <span className="flex size-11 items-center justify-center rounded-lg bg-surface-page text-ink-subtle">
          <CalendarDays className="size-5" aria-hidden />
        </span>
        <p className="text-sm font-semibold text-ink-primary">No appointments yet</p>
        <p className="text-[13px] text-ink-muted">Booked sessions with this student will appear here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        {paged.map((a) => (
          <article
            key={a.id}
            className={cn(
              'flex flex-col gap-2.5 rounded-lg border border-line border-l-[3px] bg-white p-3.5 shadow-2xs',
              APPT_ACCENT[a.status],
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1 font-medium text-ink-primary">
                  <CalendarDays className="size-3.5 text-ink-subtle" aria-hidden />
                  {formatIsoDay(a.startTime)}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums text-ink-subtle">
                  <Clock3 className="size-3.5" aria-hidden />
                  {formatIsoTime(a.startTime)} – {formatIsoTime(a.endTime)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {a.consultationMode ? (
                  <span className="rounded-sm bg-surface-page px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary ring-1 ring-inset ring-line">
                    {a.consultationMode}
                  </span>
                ) : null}
                <BookingStatusBadge status={a.status} />
              </div>
            </div>

            <p className="line-clamp-2 text-[13px] font-medium leading-snug text-ink-primary">
              {a.reason || 'No reason provided.'}
            </p>

            {a.decisionNote && (
              <p className="flex items-start gap-1.5 rounded-md bg-brand-soft/60 px-2.5 py-1.5 text-xs leading-relaxed text-brand-ink">
                <MessageSquareWarning className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span className="line-clamp-2">{a.decisionNote}</span>
              </p>
            )}

            {a.consultationSummary && (
              <p className="flex items-start gap-1.5 rounded-md bg-surface-page px-2.5 py-1.5 text-xs leading-relaxed text-ink-secondary">
                <FileText className="mt-0.5 size-3.5 shrink-0 text-ink-subtle" aria-hidden />
                <span className="line-clamp-2">{a.consultationSummary}</span>
              </p>
            )}
          </article>
        ))}
      </div>

      {appointments.length > APPT_PAGE_SIZE && (
        <div className="overflow-hidden rounded-lg border border-line bg-white">
          <Pagination
            page={page}
            pageSize={APPT_PAGE_SIZE}
            total={appointments.length}
            noun="appointments"
            onChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
