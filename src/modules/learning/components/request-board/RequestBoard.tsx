// Three-column board (pending, in progress, resolved) of the student's advising tickets.

import { WarningCircle } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { EmptyState } from '@/shared/components/common/EmptyState';
import type { AdvisingRequest } from '../../../advising/types/advising';
import { COLUMNS, type BoardColumn } from './requestBoardModel';
import { TicketCard } from './TicketCard';

const COLUMN_CLASS =
  'flex min-h-[260px] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs lg:min-h-0';

function Column({ column, items, onOpen }: { column: BoardColumn; items: AdvisingRequest[]; onOpen: (id: string) => void }) {
  const EmptyIcon = column.emptyIcon;
  return (
    <section aria-label={column.title} className={COLUMN_CLASS}>
      <header className={cn('flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3', column.headerClass)}>
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-md', column.iconClass)}>
            <column.icon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold tracking-tight text-ink-primary">{column.title}</h2>
            <p className="truncate text-[11px] text-ink-muted">{column.hint}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-sm bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-ink-primary ring-1 ring-inset ring-line">
          {items.length}
        </span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain bg-surface-page p-3">
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-md border border-dashed border-line bg-white/60 px-4 py-10 text-center">
            <span className="flex size-10 items-center justify-center rounded-md bg-surface-page text-ink-subtle">
              <EmptyIcon className="size-5" aria-hidden />
            </span>
            <p className="text-[13px] font-semibold text-ink-secondary">No requests yet</p>
            <p className="max-w-[220px] text-[12px] leading-relaxed text-ink-subtle">{column.empty}</p>
          </div>
        ) : (
          items.map((request) => <TicketCard key={request.id} request={request} onOpen={() => onOpen(request.id)} />)
        )}
      </div>
    </section>
  );
}

export function RequestBoard({
  grouped,
  onOpen,
  className,
}: {
  grouped: Record<BoardColumn['key'], AdvisingRequest[]>;
  onOpen: (id: string) => void;
  /** Sizing from the page; on lg screens the columns fill it and scroll on their own. */
  className?: string;
}) {
  return (
    <div className={cn('grid gap-4 lg:grid-cols-3 lg:grid-rows-[minmax(0,1fr)]', className)}>
      {COLUMNS.map((column) => (
        <Column key={column.key} column={column} items={grouped[column.key]} onOpen={onOpen} />
      ))}
    </div>
  );
}

export function RequestBoardError({ onRetry, className }: { onRetry: () => void; className?: string }) {
  return (
    <div className={cn('rounded-lg border border-line bg-white', className)}>
      <EmptyState
        icon={<WarningCircle className="size-5" aria-hidden />}
        title="Could not load your requests"
        description="The advising requests failed to load. Check your connection, then try again — the requests you sent are kept."
      />
      <div className="flex justify-center pb-6">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover"
        >
          Retry
        </button>
      </div>
    </div>
  );
}

export function RequestBoardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('grid gap-4 lg:grid-cols-3 lg:grid-rows-[minmax(0,1fr)]', className)} aria-label="Loading advising requests">
      {[0, 1, 2].map((column) => (
        <div key={column} className="flex min-h-[260px] flex-col overflow-hidden rounded-lg border border-line bg-white lg:min-h-0">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-page px-4 py-3">
            <div className="h-8 w-32 animate-pulse rounded-md bg-line-soft" />
            <div className="h-6 w-8 animate-pulse rounded-sm bg-line-soft" />
          </div>
          <div className="flex flex-1 flex-col gap-3 bg-surface-page p-3">
            {[0, 1].map((card) => (
              <div key={card} className="rounded-lg border border-line bg-white p-4">
                <div className="h-4 w-3/4 animate-pulse rounded-sm bg-line-soft" />
                <div className="mt-2.5 h-3 w-full animate-pulse rounded-sm bg-line-soft" />
                <div className="mt-1.5 h-3 w-2/3 animate-pulse rounded-sm bg-line-soft" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
