// Row markup for the advisor's assigned-student ticket table.

import { cn } from '@/shared/lib/utils';
import { TableCell, TableRow } from '../../../shared/components/common/table/TablePrimitives';
import { RequestRowActions } from './RequestRowActions';
import { RequestStatusBadge } from './RequestStatusBadge';
import { RequestTypeLabel } from './RequestTypeLabel';
import type { AdvisingRequest } from '../types/advising';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

function initialsOf(name: string | null | undefined) {
  return (name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

interface RequestTableRowProps {
  request: AdvisingRequest;
  onOpen: () => void;
}

export function RequestTableRow({ request: r, onOpen }: RequestTableRowProps) {
  return (
    <TableRow>
      <TableCell>
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className={cn(
              'flex size-10 shrink-0 items-center justify-center',
              'rounded-lg bg-brand text-xs font-semibold text-white shadow-2xs',
            )}
          >
            {initialsOf(r.studentName)}
          </span>
          <div className="min-w-0">
            <p className="block max-w-full truncate text-sm font-semibold text-ink-primary">{r.studentName ?? '—'}</p>
            <p className="mt-0.5 truncate font-mono text-xs text-ink-muted">{r.studentCode ?? '—'}</p>
          </div>
        </div>
      </TableCell>
      <TableCell className="max-w-40">
        <span className="block truncate" title={r.description ?? undefined}>
          <RequestTypeLabel requestType={r.requestType} />
        </span>
        {r.description && (
          <span className="mt-0.5 block max-w-40 truncate text-xs font-normal text-ink-muted" title={r.description}>
            {r.description}
          </span>
        )}
      </TableCell>
      <TableCell className="max-w-[240px]">
        <span className="line-clamp-2 font-semibold leading-snug text-ink-primary" title={r.title}>
          {r.title}
        </span>
      </TableCell>
      <TableCell className="whitespace-nowrap font-medium tabular-nums">{formatDate(r.createdAt)}</TableCell>
      <TableCell className="whitespace-nowrap">
        <RequestStatusBadge status={r.status} className="px-3 py-1 text-xs font-semibold" />
      </TableCell>
      <TableCell className="whitespace-nowrap">
        <span className="block text-sm font-semibold tabular-nums text-ink-primary">
          {r.studentMajorGroupCode ?? '—'}
        </span>
      </TableCell>
      <TableCell>
        <div className="flex items-center justify-end gap-2">
          <RequestRowActions request={r} onOpen={onOpen} />
        </div>
      </TableCell>
    </TableRow>
  );
}
