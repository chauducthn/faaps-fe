// Single clickable row in StudentUnifiedHistory with uniform Channel and Status tags.

import type { KeyboardEvent } from 'react';
import { CalendarBlank as CalendarDays, Tray as Inbox } from '@phosphor-icons/react';
import { TableCell, TableRow } from '@/shared/components/common/table/TablePrimitives';
import { RequestStatusBadge } from '../../../advising/components/RequestStatusBadge';
import { formatIsoDay, formatIsoTime } from '../../../../shared/lib/appointmentDate';
import { BookingStatusBadge } from '../AppointmentBits';
import type { UnifiedHistoryEntry } from './HistoryEntryDetail';

const TYPE_TAG_BASE =
  'inline-flex h-6 items-center gap-1 rounded-sm px-2 text-[11px] font-semibold leading-none';
const CHANNEL_TAG_CLASS =
  'inline-flex h-6 w-[100px] items-center justify-center rounded-sm bg-surface-page px-2 ' +
  'text-[11px] font-medium leading-none text-ink-secondary ring-1 ring-inset ring-line';
const STATUS_TAG_CLASS = 'h-6 w-[116px] justify-center py-0 leading-none';
const CLICKABLE_ROW_CLASS =
  'cursor-pointer focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-inset focus-visible:ring-brand/40';

interface Props {
  entry: UnifiedHistoryEntry;
  onSelect: (entry: UnifiedHistoryEntry) => void;
}

function handleKeyDown(event: KeyboardEvent<HTMLTableRowElement>, open: () => void) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    open();
  }
}

export function HistoryTableRow({ entry, onSelect }: Props) {
  const isAppointment = entry.kind === 'appointment';
  const channelLabel = isAppointment
    ? (entry.data.consultationMode ?? '—')
    : (entry.data.requestType || '—');
  const message = isAppointment ? entry.data.reason || '—' : entry.data.title || '—';

  return (
    <TableRow
      tabIndex={0}
      onClick={() => onSelect(entry)}
      onKeyDown={(event) => handleKeyDown(event, () => onSelect(entry))}
      className={CLICKABLE_ROW_CLASS}
    >
      <TableCell className="whitespace-nowrap py-2">
        {isAppointment ? (
          <span className={`${TYPE_TAG_BASE} bg-brand-soft text-brand-ink`}>
            <CalendarDays className="size-3" aria-hidden />
            Appointment
          </span>
        ) : (
          <span className={`${TYPE_TAG_BASE} bg-surface-page text-ink-secondary ring-1 ring-inset ring-line`}>
            <Inbox className="size-3" aria-hidden />
            Request
          </span>
        )}
      </TableCell>
      <TableCell className="whitespace-nowrap py-2">
        {isAppointment ? (
          <>
            <span className="block text-xs font-medium text-ink-primary">
              {formatIsoDay(entry.data.startTime)}
            </span>
            <span className="block text-[11px] tabular-nums text-ink-subtle">
              {formatIsoTime(entry.data.startTime)} – {formatIsoTime(entry.data.endTime)}
            </span>
          </>
        ) : (
          <span className="text-xs font-medium text-ink-primary">{formatIsoDay(entry.data.createdAt)}</span>
        )}
      </TableCell>
      <TableCell className="max-w-[320px] py-2">
        <p className="truncate text-xs font-medium text-ink-primary" title={message}>
          {message}
        </p>
      </TableCell>
      <TableCell align="center" className="whitespace-nowrap py-2">
        <span className={CHANNEL_TAG_CLASS} title={channelLabel}>
          <span className="truncate">{channelLabel}</span>
        </span>
      </TableCell>
      <TableCell align="center" className="whitespace-nowrap py-2">
        {isAppointment ? (
          <BookingStatusBadge status={entry.data.status} className={STATUS_TAG_CLASS} />
        ) : (
          <RequestStatusBadge status={entry.data.status} className={STATUS_TAG_CLASS} />
        )}
      </TableCell>
    </TableRow>
  );
}
