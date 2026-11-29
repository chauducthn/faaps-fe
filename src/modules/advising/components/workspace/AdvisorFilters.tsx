// Search field and filter row shared by the advisor ADVISING pages.
//
// The admin list pages use one search field: a neutral input with a leading magnifier and a
// clear button, `h-9`, inside the filter bar of the card. The ADVISING pages used three
// different search inputs, so this module owns the single version used from now on.

import type { ReactNode } from 'react';
import { MagnifyingGlass as Search, X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';

const FIELD_CLASS =
  'h-9 w-full rounded-lg border border-line bg-white pl-9 pr-8 text-[13px] text-ink-primary ' +
  'placeholder:text-ink-subtle transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';

interface AdvisorSearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Accessible name of the field; also the accessible name of the clear button context. */
  ariaLabel: string;
  className?: string;
}

export function AdvisorSearchField({
  value,
  onChange,
  placeholder,
  ariaLabel,
  className,
}: AdvisorSearchFieldProps) {
  return (
    <div className={cn('relative min-w-0 flex-1 basis-full sm:basis-auto', className)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={FIELD_CLASS}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={`Clear ${ariaLabel.toLowerCase()}`}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-subtle hover:text-ink-muted"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

/** A native select in the same visual language as the search field. */
export const ADVISOR_SELECT_CLASS =
  'h-9 w-full appearance-none truncate rounded-lg border border-line bg-white pl-3 pr-7 text-[13px] ' +
  'font-medium text-ink-secondary transition-colors hover:border-ink-subtle/50 focus:border-brand ' +
  'focus:outline-none focus:ring-2 focus:ring-brand/15';

interface AdvisorSelectProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  children: ReactNode;
  className?: string;
}

export function AdvisorSelect({
  value,
  onChange,
  ariaLabel,
  children,
  className,
}: AdvisorSelectProps) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={ariaLabel}
      className={cn(ADVISOR_SELECT_CLASS, className)}
    >
      {children}
    </select>
  );
}
