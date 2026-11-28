import { BookOpen, MagnifyingGlass, WarningCircle, X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { DRAFT_SEM } from './curriculumDraftHelpers';

interface Props {
  curriculumName?: string;
  currentGpa: number | null;
  totalCourses: number;
  passedCredits: number;
  totalCredits: number;
  currentTabSem?: number;
  currentTabCoursesCount: number;
  currentTabCredits: number;
  overLimit: boolean;
  maxCoursesLimit: number;
  maxCreditsLimit: number;
  currentSem: number;
  draftCount: number;
  isSaving: boolean;
  showControls: boolean;
  search: string;
  onSearchChange: (val: string) => void;
  onLoadDefaultDraft: () => void;
  onClearDraft: () => void;
}

export function CurriculumCardHeader({
  curriculumName, currentGpa, totalCourses, passedCredits, totalCredits,
  currentTabSem, currentTabCoursesCount, currentTabCredits, overLimit,
  maxCoursesLimit, maxCreditsLimit, currentSem, draftCount, isSaving,
  showControls, search, onSearchChange, onLoadDefaultDraft, onClearDraft,
}: Props) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line-soft px-5 py-3.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
          <BookOpen className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {curriculumName && (
              <span className="text-sm font-semibold tracking-tight text-ink-primary">{curriculumName}</span>
            )}
            <span className="rounded-sm bg-brand-soft px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-brand-ink ring-1 ring-inset ring-brand/20">
              GPA {currentGpa != null ? currentGpa.toFixed(2) : '—'}
            </span>
            {overLimit && (
              <span className="inline-flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-700 ring-1 ring-inset ring-amber-600/15">
                <WarningCircle className="size-3.5" weight="fill" aria-hidden /> {currentTabCoursesCount}/{maxCoursesLimit} · {currentTabCredits}/{maxCreditsLimit} cr
              </span>
            )}
          </div>
          <p className="truncate text-xs text-ink-muted">
            {totalCourses} courses ·{' '}
            <span className="font-semibold tabular-nums text-ink-secondary">
              {passedCredits}/{totalCredits}
            </span>{' '}
            credits passed
          </p>
        </div>
      </div>
      {showControls && (
        <div className="flex flex-wrap items-center gap-2">
          {currentTabSem === DRAFT_SEM && (
            <>
              <button
                type="button"
                disabled={isSaving}
                onClick={onLoadDefaultDraft}
                className="inline-flex h-8 items-center rounded-md border border-brand/25 bg-white px-2.5 text-[11px] font-semibold text-brand-ink transition-colors hover:bg-brand-soft disabled:opacity-50"
              >
                Load Sem {currentSem}
              </button>
              <button
                type="button"
                disabled={isSaving || draftCount === 0}
                onClick={onClearDraft}
                className="inline-flex h-8 items-center rounded-md border border-line bg-white px-2.5 text-[11px] font-semibold text-ink-secondary transition-colors hover:border-red-200 hover:text-red-600 disabled:opacity-50"
              >
                Clear Draft
              </button>
            </>
          )}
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
