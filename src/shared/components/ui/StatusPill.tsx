import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';

/**
 * Semantic tones for a status pill. Orange is reserved for the brand accent,
 * so status pills use neutral / success / warning / danger only.
 */
export type StatusPillTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';

const TONE_CLASS: Record<StatusPillTone, string> = {
  neutral: 'bg-surface-page text-ink-muted ring-1 ring-inset ring-line',
  brand: 'bg-brand-soft text-brand-ink ring-1 ring-inset ring-brand/20',
  success: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15',
  warning: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/15',
  danger: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/15',
};

interface StatusPillProps {
  tone?: StatusPillTone;
  children: ReactNode;
  /** Optional leading glyph that carries the meaning (a filled check, a warning). */
  icon?: ReactNode;
  className?: string;
}

/**
 * Small status tag. 6px radius, 11px text — the shared shape for every
 * account or record status in the product.
 */
export function StatusPill({ tone = 'neutral', children, icon, className }: StatusPillProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-medium leading-4',
        TONE_CLASS[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
