import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';

/**
 * Page header of a student portal page: an eyebrow label, the page title, an
 * optional description and the page actions on the right.
 */
export function StudentPageHeader({
  eyebrow,
  title,
  description,
  actions,
  children,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Extra content rendered under the description. */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">{eyebrow}</p>
        )}
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-ink-primary">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-ink-muted">{description}</p>}
        {children}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
