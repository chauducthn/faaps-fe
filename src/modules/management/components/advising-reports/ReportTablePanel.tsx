// Shared frame for an Advising Reports tab: fixed toolbar, a table that owns the scroll, pinned pagination.

import type { ReactNode } from 'react';
import { DataTablePagination } from '@/shared/components/common/data-table/DataTablePagination';
import type { ClientPaginationState } from '@/shared/hooks/useClientPagination';

export const REPORT_PAGE_SIZES = [10, 20, 50];

export const REPORT_INPUT_CLASS =
  'h-9 rounded-md border border-line bg-white px-3 text-[13px] text-ink-primary placeholder:text-ink-subtle ' +
  'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';

export const REPORT_TABLE_CLASS = 'min-h-0 flex-1 overflow-auto rounded-none border-0 shadow-none';

interface ReportTablePanelProps {
  /** Title block on the left of the toolbar. */
  heading: ReactNode;
  /** Filters and actions on the right of the toolbar. */
  controls?: ReactNode;
  /** Optional second toolbar row (secondary filters). */
  subbar?: ReactNode;
  pagination: ClientPaginationState;
  children: ReactNode;
}

export function ReportTablePanel({ heading, controls, subbar, pagination, children }: ReportTablePanelProps) {
  return (
    <section className="admin-fill flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-3">{heading}</div>
        {controls && <div className="flex flex-wrap items-center gap-2">{controls}</div>}
      </div>
      {subbar && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line-soft bg-surface-page/50 px-4 py-2">
          {subbar}
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
      <div className="shrink-0 border-t border-line-soft bg-surface-page/40 px-4 py-2">
        <DataTablePagination {...pagination} pageSizes={REPORT_PAGE_SIZES} showPageSizeSelect showPageJump />
      </div>
    </section>
  );
}

export function ReportPanelTitle({ icon, title, hint }: { icon: ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-brand">
      {icon}
      <h2 className="truncate text-sm font-semibold text-ink-primary">{title}</h2>
      {hint && <span className="hidden truncate text-xs text-ink-muted lg:inline">{hint}</span>}
    </div>
  );
}
