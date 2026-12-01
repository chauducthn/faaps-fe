// Read-only detail view for a selected record inside StudentUnifiedHistory.

import { ArrowLeft, ArrowSquareOut, CalendarBlank, Tray as Inbox } from '@phosphor-icons/react';
import { formatIsoDay, formatIsoTime } from '../../../../shared/lib/appointmentDate';
import { RequestStatusBadge } from '../../../advising/components/RequestStatusBadge';
import { REQUEST_TYPE_LABELS } from '../../../advising/components/RequestTypeLabel';
import type { AdvisingRequest } from '../../../advising/types/advising';
import type { AdvisorAppointment } from '../../types/appointment';
import { BookingStatusBadge } from '../AppointmentBits';

export type UnifiedHistoryEntry =
  | { kind: 'appointment'; id: string; sortKey: string; data: AdvisorAppointment }
  | { kind: 'request'; id: string; sortKey: string; data: AdvisingRequest };

interface Props {
  entry: UnifiedHistoryEntry;
  onBack: () => void;
}

function MetaCell({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md border border-line-soft bg-surface-page px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">{label}</p>
      <div className="mt-0.5 text-xs font-medium text-ink-primary">{value}</div>
    </div>
  );
}

function TextSection({ label, content }: { label: string; content: string }) {
  return (
    <section className="rounded-md border border-line bg-white p-3.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">{label}</p>
      <p className="mt-1.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-ink-primary">{content}</p>
    </section>
  );
}

function isSafeHttpUrl(url: string | null | undefined): url is string {
  return Boolean(url && /^https?:\/\//i.test(url.trim()));
}

export function HistoryEntryDetail({ entry, onBack }: Props) {
  const isAppointment = entry.kind === 'appointment';

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white">
      <header
        className={
          'flex shrink-0 flex-wrap items-center justify-between gap-2 ' +
          'border-b border-line-soft bg-surface-page/60 px-4 py-2.5'
        }
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className={
              'inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs ' +
              'font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary ' +
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40'
            }
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Back to history
          </button>

          {isAppointment ? (
            <span
              className={
                'inline-flex items-center gap-1 rounded-sm bg-brand-soft px-2 py-0.5 ' +
                'text-[11px] font-semibold text-brand-ink'
              }
            >
              <CalendarBlank className="size-3" aria-hidden />
              Appointment
            </span>
          ) : (
            <span
              className={
                'inline-flex items-center gap-1 rounded-sm bg-surface-page px-2 py-0.5 ' +
                'text-[11px] font-semibold text-ink-secondary ring-1 ring-inset ring-line'
              }
            >
              <Inbox className="size-3" aria-hidden />
              Request
            </span>
          )}
        </div>

        {isAppointment ? (
          <BookingStatusBadge status={entry.data.status} />
        ) : (
          <RequestStatusBadge status={entry.data.status} />
        )}
      </header>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-surface-sunken p-4">
        {isAppointment ? (
          <>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <MetaCell label="Date" value={formatIsoDay(entry.data.startTime)} />
              <MetaCell
                label="Time"
                value={
                  <span className="tabular-nums">
                    {formatIsoTime(entry.data.startTime)} – {formatIsoTime(entry.data.endTime)}
                  </span>
                }
              />
              <MetaCell label="Channel" value={entry.data.consultationMode ?? '—'} />
            </div>

            {entry.data.location ? <MetaCell label="Location" value={entry.data.location} /> : null}

            {isSafeHttpUrl(entry.data.meetingLink) ? (
              <MetaCell
                label="Meeting link"
                value={
                  <a
                    href={entry.data.meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-brand-ink hover:underline"
                  >
                    <span className="truncate">{entry.data.meetingLink}</span>
                    <ArrowSquareOut className="size-3.5 shrink-0" aria-hidden />
                  </a>
                }
              />
            ) : null}

            <TextSection label="Advising request message" content={entry.data.reason || '—'} />
            {entry.data.decisionNote ? (
              <TextSection label="Decision note" content={entry.data.decisionNote} />
            ) : null}
            {entry.data.consultationSummary ? (
              <TextSection label="Consultation summary" content={entry.data.consultationSummary} />
            ) : null}
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <MetaCell label="Created" value={formatIsoDay(entry.data.createdAt)} />
              <MetaCell
                label="Request type"
                value={REQUEST_TYPE_LABELS[entry.data.requestType] ?? entry.data.requestType ?? '—'}
              />
              <MetaCell label="Advisor" value={entry.data.advisorName ?? 'Unassigned'} />
            </div>

            <TextSection label="Title" content={entry.data.title || '—'} />
            {entry.data.description ? (
              <TextSection label="Advising request message" content={entry.data.description} />
            ) : null}
            {entry.data.resolutionSummary ? (
              <TextSection label="Resolution summary" content={entry.data.resolutionSummary} />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
