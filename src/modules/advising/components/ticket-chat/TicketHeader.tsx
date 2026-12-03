// Header of the advisor ticket chat: student, ticket meta, who handles it, and the related actions.

import { CalendarPlus, CheckCircle, Prohibit, X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { RequestStatusBadge } from '../RequestStatusBadge';
import { Student360Button } from '../Student360Button';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import { formatStamp, initialsOf, typeLabelOf } from '../chat/format';
import type { AdvisingRequest } from '../../types/advising';

function Outcome({ live, fallbackComment }: { live: AdvisingRequest; fallbackComment?: string | null }) {
  const closed = live.status === 'RESOLVED' || live.status === 'REJECTED' || live.status === 'CANCELLED';
  const commentText = live.resolutionSummary || fallbackComment || null;
  if (!closed || !commentText) return null;
  const rejected = live.status === 'REJECTED';
  return (
    <p
      className={cn(
        'mt-3 flex items-start gap-2 rounded-lg border px-4 py-3.5 text-sm font-medium leading-relaxed',
        rejected ? 'border-red-200 bg-red-50 text-red-900' : 'border-emerald-200 bg-emerald-50 text-emerald-900',
      )}
    >
      {rejected ? (
        <Prohibit className="mt-0.5 size-4 shrink-0" aria-hidden />
      ) : (
        <CheckCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      )}
      <span className="whitespace-pre-wrap break-words">
        <span className="font-semibold">{rejected ? 'Rejection note: ' : 'Advisor comment: '}</span>
        {commentText}
      </span>
    </p>
  );
}

interface TicketHeaderProps {
  live: AdvisingRequest | null;
  fallbackComment?: string | null;
  onClose: () => void;
  onSchedule: () => void;
}

export function TicketHeader({ live, fallbackComment, onClose, onSchedule }: TicketHeaderProps) {
  const meta = [live?.studentCode, typeLabelOf(live?.requestType ?? ''), live?.createdAt && `Sent ${formatStamp(live.createdAt)}`];
  return (
    <div className="border-b border-line p-5 sm:px-6">
      <div className="flex items-start gap-3.5">
        <span
          aria-hidden
          className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-ink-primary text-sm font-semibold text-surface-page"
        >
          {initialsOf(live?.studentName)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="break-words text-[17px] font-semibold tracking-tight text-ink-primary">
                {live?.title || 'Advising Request'}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-ink-muted">
                <span className="font-semibold text-ink-primary">{live?.studentName ?? '—'}</span>
                {meta.filter(Boolean).map((part) => (
                  <span key={String(part)} className="tabular-nums">
                    · {part}
                  </span>
                ))}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {live && <RequestStatusBadge status={live.status} />}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="inline-flex size-9 items-center justify-center rounded-md text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink-primary"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <Student360Button studentId={live?.studentId} studentName={live?.studentName} className="h-10" />
            <button
              type="button"
              onClick={onSchedule}
              disabled={!live?.studentId}
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line bg-white px-4 text-sm font-medium text-ink-secondary transition-colors hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarPlus className="size-4" aria-hidden /> Schedule Appointment
            </button>
            {live?.linkedAppointmentId && (
              <StatusPill tone="success" icon={<CheckCircle className="size-3.5" aria-hidden />}>
                An appointment is already linked to this request
              </StatusPill>
            )}
          </div>
        </div>
      </div>
      {live?.description && (
        <p className="mt-4 whitespace-pre-wrap break-words rounded-md bg-surface-page px-4 py-3.5 text-sm font-medium leading-relaxed text-ink-secondary ring-1 ring-inset ring-line">
          {live.description}
        </p>
      )}
      {live && <Outcome live={live} fallbackComment={fallbackComment} />}
    </div>
  );
}
