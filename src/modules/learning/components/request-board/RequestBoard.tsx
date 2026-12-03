// The student's advising tickets: a status filter (All / Pending / In Progress / Resolved) over a card grid.
// A grid sized by the tickets replaces three full-height columns, which left most of the screen empty.

import { useState } from 'react';
import { Tray, WarningCircle } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { EmptyState } from '@/shared/components/common/EmptyState';
import type { AdvisingRequest } from '../../../advising/types/advising';
import { COLUMNS, type BoardColumn, type ColumnKey } from './requestBoardModel';
import { TicketCard } from './TicketCard';

type Filter = 'ALL' | ColumnKey;

const GRID_CLASS = 'grid content-start gap-3 md:grid-cols-2 xl:grid-cols-3';

const ALL_EMPTY = {
  title: 'No requests yet',
  body: 'Use New Ticket to ask your advisor anything. Your requests and their replies show up here.',
  Icon: Tray,
};

function FilterTab({
  label,
  count,
  dotClass,
  active,
  onSelect,
}: {
  label: string;
  count: number;
  dotClass?: string;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onSelect}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors',
        active ? 'bg-white text-ink-primary shadow-2xs ring-1 ring-line' : 'text-ink-muted hover:text-ink-primary',
      )}
    >
      {dotClass && <span aria-hidden className={cn('size-1.5 rounded-full', dotClass)} />}
      {label}
      <span className="rounded-sm bg-surface-page px-1.5 text-[11px] font-semibold tabular-nums text-ink-secondary">
        {count}
      </span>
    </button>
  );
}

export function RequestBoard({
  grouped,
  onOpen,
  className,
}: {
  grouped: Record<BoardColumn['key'], AdvisingRequest[]>;
  onOpen: (id: string) => void;
  /** Sizing from the page; on lg screens the grid fills it and scrolls on its own. */
  className?: string;
}) {
  const [filter, setFilter] = useState<Filter>('ALL');
  const all = COLUMNS.flatMap((column) => grouped[column.key]);
  const column = COLUMNS.find((c) => c.key === filter);
  const items = column ? grouped[column.key] : all;
  const empty = column ? { title: 'Nothing here yet', body: column.empty, Icon: column.emptyIcon } : ALL_EMPTY;

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Filter requests by status" className="flex flex-wrap gap-1 rounded-lg bg-line-soft/60 p-1">
          <FilterTab label="All" count={all.length} active={filter === 'ALL'} onSelect={() => setFilter('ALL')} />
          {COLUMNS.map((c) => (
            <FilterTab
              key={c.key}
              label={c.title}
              count={grouped[c.key].length}
              dotClass={c.dotClass}
              active={filter === c.key}
              onSelect={() => setFilter(c.key)}
            />
          ))}
        </div>
        {column && <p className="text-xs text-ink-muted">{column.hint}</p>}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {items.length === 0 ? (
          <div
            className={cn(
              'flex h-full min-h-50 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed',
              'border-line px-4 text-center',
            )}
          >
            <span className="flex size-10 items-center justify-center rounded-md bg-white text-ink-subtle ring-1 ring-line">
              <empty.Icon className="size-5" aria-hidden />
            </span>
            <p className="text-[13px] font-semibold text-ink-secondary">{empty.title}</p>
            <p className="max-w-xs text-xs leading-relaxed text-ink-subtle">{empty.body}</p>
          </div>
        ) : (
          <div className={GRID_CLASS}>
            {items.map((request) => (
              <TicketCard key={request.id} request={request} onOpen={() => onOpen(request.id)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function RequestBoardError({ onRetry, className }: { onRetry: () => void; className?: string }) {
  return (
    <div className={cn('rounded-lg border border-line bg-white', className)}>
      <EmptyState
        icon={<WarningCircle className="size-5" aria-hidden />}
        title="Could not load your requests"
        description={
          'The advising requests failed to load. Check your connection, then try again — the requests you sent are kept.'
        }
      />
      <div className="flex justify-center pb-6">
        <button
          type="button"
          onClick={onRetry}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-4 text-[13px] font-semibold text-white',
            'hover:bg-brand-hover',
          )}
        >
          Retry
        </button>
      </div>
    </div>
  );
}

export function RequestBoardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3', className)} aria-label="Loading advising requests">
      <div className="h-10 w-80 max-w-full animate-pulse rounded-lg bg-line-soft" />
      <div className={GRID_CLASS}>
        {[0, 1, 2].map((card) => (
          <div key={card} className="rounded-lg border border-line bg-white p-4">
            <div className="h-4 w-3/4 animate-pulse rounded-sm bg-line-soft" />
            <div className="mt-2.5 h-3 w-full animate-pulse rounded-sm bg-line-soft" />
            <div className="mt-1.5 h-3 w-2/3 animate-pulse rounded-sm bg-line-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}
