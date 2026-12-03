// Compact segmented tag to switch between Book appointment, View details / Active session, and Ticket.

import { CalendarPlus, Eye, Ticket } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { formatIsoTime } from '@/shared/lib/appointmentDate';
import type { BookedAppointment } from '../../appointment/types/appointment';

export type BookingWorkspaceTab = 'book' | 'session' | 'ticket';

interface BookingViewSwitcherProps {
  effectiveTab: BookingWorkspaceTab;
  hasSession: boolean;
  isSessionLive: boolean;
  sessionAppointment: BookedAppointment | null;
  onSelectBook: () => void;
  onSelectSession: () => void;
  onSelectTicket: () => void;
}

export function BookingViewSwitcher({
  effectiveTab,
  hasSession,
  isSessionLive,
  sessionAppointment,
  onSelectBook,
  onSelectSession,
  onSelectTicket,
}: BookingViewSwitcherProps) {
  return (
    <div
      role="tablist"
      aria-label="Booking workspace view"
      className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-line bg-surface-page p-0.5"
    >
      <button
        type="button"
        role="tab"
        aria-selected={effectiveTab === 'book'}
        onClick={onSelectBook}
        className={cn(
          'inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-semibold transition-colors',
          effectiveTab === 'book'
            ? 'bg-brand text-white shadow-2xs'
            : 'text-ink-secondary hover:text-ink-primary',
        )}
      >
        <CalendarPlus className="size-3.5" aria-hidden />
        <span>Book appointment</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={effectiveTab === 'session'}
        disabled={!hasSession}
        onClick={() => { if (hasSession) onSelectSession(); }}
        title={
          isSessionLive && sessionAppointment
            ? `Active with ${sessionAppointment.advisorName} (${formatIsoTime(sessionAppointment.startTime)} – ${formatIsoTime(sessionAppointment.endTime)})`
            : sessionAppointment
              ? `View details for ${sessionAppointment.advisorName} (${formatIsoTime(sessionAppointment.startTime)})`
              : 'No appointments selected yet'
        }
        className={cn(
          'inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-semibold transition-colors',
          effectiveTab === 'session'
            ? 'bg-brand text-white shadow-2xs'
            : hasSession
              ? 'text-ink-secondary hover:text-ink-primary'
              : 'cursor-not-allowed text-ink-subtle opacity-50',
        )}
      >
        {isSessionLive ? (
          <span
            className={cn(
              'size-1.5 shrink-0 rounded-full',
              effectiveTab === 'session' ? 'bg-white' : 'bg-emerald-500 motion-safe:animate-pulse',
            )}
            aria-hidden
          />
        ) : (
          <Eye className="size-3.5" aria-hidden />
        )}
        <span>{isSessionLive ? 'Active session' : 'View details'}</span>
        {sessionAppointment && (
          <span
            className={cn(
              'hidden rounded-sm px-1 py-0.5 text-[10px] font-semibold tabular-nums sm:inline',
              effectiveTab === 'session'
                ? 'bg-white/20 text-white'
                : isSessionLive
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20'
                  : 'bg-white text-ink-muted ring-1 ring-inset ring-line',
            )}
          >
            {formatIsoTime(sessionAppointment.startTime)}
          </span>
        )}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={effectiveTab === 'ticket'}
        onClick={onSelectTicket}
        title="Create and track advising tickets with your advisor"
        className={cn(
          'inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-semibold transition-colors',
          effectiveTab === 'ticket'
            ? 'bg-brand text-white shadow-2xs'
            : 'text-ink-secondary hover:text-ink-primary',
        )}
      >
        <Ticket className="size-3.5" aria-hidden />
        <span>Tickets</span>
      </button>
    </div>
  );
}
