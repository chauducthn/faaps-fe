// Shared page header for the advisor ADVISING pages.
//
// It replaces the decorative orange hero that used to sit on top of those pages: a small
// eyebrow label, the page title, an optional description and the page actions on one line.
// The advisor portal header already shows the section label, so this row only carries the
// page context and the actions that belong to the page itself.

import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';

interface AdvisorPageHeaderProps {
  /** Small uppercase section label, e.g. "Advising · Queue". */
  eyebrow: string;
  title: string;
  description?: ReactNode;
  /** Page actions (filters, links, refresh). */
  actions?: ReactNode;
  className?: string;
}

export function AdvisorPageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: AdvisorPageHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-3', className)}>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">{eyebrow}</p>
        <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-ink-primary">{title}</h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ink-muted">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
