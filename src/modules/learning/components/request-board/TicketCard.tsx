// One ticket on the student board: title, status, a short description and who is handling it.

import { Clock, User } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import type { AdvisingRequest } from '../../../advising/types/advising';
import { initialsOf, relativeTime, STATUS_LABELS, STATUS_TONES } from './requestBoardModel';

export function TicketCard({ request, onOpen }: { request: AdvisingRequest; onOpen: () => void }) {
  const closed = request.status === 'RESOLVED' || request.status === 'CANCELLED';

  return (
    <article
      className={cn(
        'group rounded-lg border border-line bg-white p-4 shadow-2xs transition-colors',
        'hover:border-brand/40 focus-within:border-brand/40',
      )}
    >
      <button type="button" onClick={onOpen} className="block w-full text-left">
        <div className="flex items-start justify-between gap-2.5">
          <h3
            className="min-w-0 flex-1 break-words text-sm font-semibold leading-snug tracking-tight text-ink-primary transition-colors group-hover:text-brand-ink"
            title={request.title}
          >
            {request.title}
          </h3>
          <StatusPill tone={STATUS_TONES[request.status]} className="uppercase tracking-wide">
            {STATUS_LABELS[request.status] ?? STATUS_LABELS.PENDING}
          </StatusPill>
        </div>

        {request.description && (
          <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-muted">{request.description}</p>
        )}

        {closed && request.resolutionSummary && (
          <p className="mt-3 line-clamp-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] leading-relaxed text-emerald-900">
            {request.resolutionSummary}
          </p>
        )}

        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-line-soft pt-3">
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-ink-subtle">
            <Clock className="size-4 shrink-0" aria-hidden />
            <time dateTime={request.createdAt}>{relativeTime(request.createdAt)}</time>
          </span>
          {request.advisorName ? (
            <span className="flex min-w-0 items-center gap-1.5">
              <span
                aria-hidden
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[10px] font-semibold text-brand-ink ring-1 ring-inset ring-brand/20"
              >
                {initialsOf(request.advisorName)}
              </span>
              <span className="truncate text-[11px] font-medium text-ink-secondary" title={request.advisorName}>
                {request.advisorName}
              </span>
            </span>
          ) : (
            <span className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-ink-subtle">
              <User className="size-4" aria-hidden />
              No advisor yet
            </span>
          )}
        </div>
      </button>
    </article>
  );
}
