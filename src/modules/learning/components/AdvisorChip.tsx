// The advisor assigned to the student, as a compact chip for the Home header (next to Book Slot / Ask Advisor).

import { User as UserRound } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { AdvisorInfo } from '@/modules/advising/types/advising';

const STATUS_DOT: Record<AdvisorInfo['status'], { label: string; cls: string }> = {
  ACTIVE: { label: 'Active', cls: 'bg-emerald-500' },
  INACTIVE: { label: 'Inactive', cls: 'bg-ink-subtle' },
  ON_LEAVE: { label: 'On leave', cls: 'bg-amber-500' },
};

export function AdvisorChip({ advisor, className }: { advisor: AdvisorInfo | null | undefined; className?: string }) {
  if (!advisor) {
    return (
      <span
        className={cn(
          'inline-flex h-9 items-center gap-2 rounded-md border border-dashed border-line px-3 text-xs text-ink-muted',
          className,
        )}
      >
        <UserRound className="size-4" aria-hidden />
        No advisor assigned yet
      </span>
    );
  }
  const status = STATUS_DOT[advisor.status] ?? STATUS_DOT.INACTIVE;
  const details = [advisor.advisorCode, advisor.email, advisor.phone].filter(Boolean).join(' · ');
  return (
    <span
      title={details}
      className={cn('inline-flex h-9 min-w-0 items-center gap-2 rounded-md border border-line bg-white px-2.5', className)}
    >
      <span
        aria-hidden
        className="relative flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand-ink ring-1 ring-inset ring-brand/20"
      >
        {advisor.fullName?.charAt(0).toUpperCase() ?? 'A'}
        <span className={cn('absolute -bottom-0.5 -right-0.5 size-2 rounded-full ring-2 ring-white', status.cls)} />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Advisor</span>
        <span className="block max-w-40 truncate text-xs font-semibold text-ink-primary">
          {advisor.fullName}
          <span className="sr-only"> ({status.label})</span>
        </span>
      </span>
    </span>
  );
}
