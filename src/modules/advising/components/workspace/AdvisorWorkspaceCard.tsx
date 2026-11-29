// Workspace card for the advisor ADVISING pages.
//
// Admin list pages are built from one card that holds the filter bar, the working area and
// the pagination, so only the working area scrolls. The ADVISING pages used to spread the
// filter bar, the table and the pagination over separate cards with their own padding, which
// made the pages taller than the viewport. This card keeps one border, one background and one
// scroll area, and the `admin-fill` class hands the remaining height to the working area.

import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';

interface AdvisorWorkspaceCardProps {
  /** Filter bar, rendered above the working area and kept in place while it scrolls. */
  toolbar?: ReactNode;
  /** The working area: the table, the list or the chart grid. */
  children: ReactNode;
  /** Pagination or a row summary, rendered under the working area. */
  footer?: ReactNode;
  /** Extra classes for the card. */
  className?: string;
  /** The card fills the remaining height and its body scrolls. */
  fill?: boolean;
}

export function AdvisorWorkspaceCard({
  toolbar,
  children,
  footer,
  className,
  fill = true,
}: AdvisorWorkspaceCardProps) {
  return (
    <section
      className={cn(
        'flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs',
        className,
      )}
    >
      {toolbar ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-line-soft bg-surface-page/50 px-4 py-3 lg:flex-nowrap">
          {toolbar}
        </div>
      ) : null}

      <div className={cn('min-h-0 flex-1', fill && 'admin-fill overflow-y-auto')}>{children}</div>

      {footer ? <div className="border-t border-line">{footer}</div> : null}
    </section>
  );
}
