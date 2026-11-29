import type { ReactNode } from 'react';
import { BookOpen, MagnifyingGlass, X } from '@phosphor-icons/react';

interface Props {
  curriculumName?: string;
  showControls: boolean;
  search: string;
  onSearchChange: (val: string) => void;
  /** Shown just before the search box (the status filter). */
  filterSlot?: ReactNode;
}

export function CurriculumCardHeader({
  curriculumName,
  showControls, search, onSearchChange, filterSlot,
}: Props) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line-soft px-5 py-3.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
          <BookOpen className="size-[18px]" aria-hidden />
        </span>
        {curriculumName && (
          <span className="min-w-0 truncate text-sm font-semibold tracking-tight text-ink-primary">{curriculumName}</span>
        )}
      </div>
      {showControls && (
        <div className="flex flex-wrap items-center gap-2">
          {filterSlot}
          <div className="relative w-48 sm:w-56">
            <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search all courses..."
              className="h-8 w-full rounded-md border border-line bg-white pr-7 pl-8 text-xs text-ink-primary placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/50 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 text-ink-subtle transition-colors hover:text-ink-secondary"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
