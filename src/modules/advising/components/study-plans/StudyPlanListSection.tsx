// Left-column request queue pane and shared formatting helpers for AdvisorStudyPlans.

import { BookOpenText as BookOpenCheck, Clock as Clock3, Tray as Inbox } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import type { StudyPlanSummary } from '../../types/study-plan';
import { AdvisorSearchField } from '../workspace/AdvisorFilters';
import {
  STUDY_PLAN_STATUS_LABEL,
  STUDY_PLAN_STATUS_TONE,
  formatStudyPlanStamp,
  initialsOf,
} from './groupPlanCourses';

interface StudyPlanListProps {
  items: StudyPlanSummary[];
  selectedId: string;
  isLoading: boolean;
  isError: boolean;
  search: string;
  page: number;
  totalPages: number;
  onSearchChange: (value: string) => void;
  onPageChange: (updater: (prev: number) => number) => void;
  onSelect: (id: string) => void;
  onRetry: () => void;
}

export function StudyPlanList({
  items,
  selectedId,
  isLoading,
  isError,
  search,
  page,
  totalPages,
  onSearchChange,
  onPageChange,
  onSelect,
  onRetry,
}: StudyPlanListProps) {
  return (
    <section
      aria-label="Study plan requests"
      className="flex min-h-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs lg:min-h-0"
    >
      <header className="shrink-0 space-y-2.5 border-b border-line-soft bg-surface-page/50 px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Inbox className="size-4 text-brand" aria-hidden />
            <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Requests</h2>
          </div>
          <span className="rounded-sm bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-ink-secondary ring-1 ring-inset ring-line">
            {items.length}
          </span>
        </div>
        <AdvisorSearchField
          value={search}
          onChange={onSearchChange}
          placeholder="Search student, code, semester..."
          ariaLabel="Search study plans"
          className="w-full"
        />
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
        {isLoading ? (
          <ul className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="flex items-center gap-3 rounded-lg border border-line p-3.5">
                <span className="size-9 shrink-0 animate-pulse rounded-lg bg-surface-page" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-1/2 animate-pulse rounded bg-surface-page" />
                  <div className="h-3 w-2/3 animate-pulse rounded bg-surface-page" />
                </div>
              </li>
            ))}
          </ul>
        ) : isError ? (
          <InlineAlert tone="error" role="alert">
            Could not load study plans.{' '}
            <button type="button" onClick={onRetry} className="font-semibold underline">
              Retry
            </button>
          </InlineAlert>
        ) : items.length === 0 ? (
          <p className="rounded-md bg-surface-page px-4 py-10 text-center text-xs font-medium text-ink-muted">
            {search.trim() ? 'No plans match your search.' : 'No study plans with this status.'}
          </p>
        ) : (
          <ul className="space-y-2">
            {items.map((plan) => {
              const selected = plan.id === selectedId;
              const needsAction = plan.status === 'SUBMITTED';
              return (
                <li key={plan.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelect(plan.id)}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors',
                      selected
                        ? 'border-brand bg-brand-soft/35 ring-1 ring-inset ring-brand/25'
                        : needsAction
                          ? 'border-brand/30 bg-white hover:bg-surface-hover'
                          : 'border-line bg-white hover:bg-surface-hover',
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold',
                        selected ? 'bg-brand text-white' : 'bg-ink-primary text-surface-page',
                      )}
                    >
                      {initialsOf(plan.studentName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-ink-primary">{plan.studentName ?? '—'}</p>
                        <StatusPill tone={STUDY_PLAN_STATUS_TONE[plan.status] ?? 'brand'}>
                          {STUDY_PLAN_STATUS_LABEL[plan.status] ?? plan.status}
                        </StatusPill>
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-ink-secondary">
                        {plan.studentCode} · {plan.semesterCode} · v{plan.version}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
                        <span className="inline-flex items-center gap-1 font-medium text-ink-secondary">
                          <BookOpenCheck className="size-3 text-ink-subtle" aria-hidden />
                          {plan.totalCredits} cr
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="size-3" aria-hidden />
                          {formatStudyPlanStamp(plan.submittedAt)}
                        </span>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {totalPages > 1 && (
        <footer className="flex shrink-0 items-center justify-between border-t border-line-soft bg-surface-page/60 px-3.5 py-2.5 text-xs font-medium text-ink-secondary">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => onPageChange((v) => v - 1)}
            className="inline-flex h-8 items-center rounded-md px-3 font-medium transition-colors hover:bg-white disabled:opacity-40"
          >
            Previous
          </button>
          <span className="tabular-nums">
            Page {page + 1} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={() => onPageChange((v) => v + 1)}
            className="inline-flex h-8 items-center rounded-md px-3 font-medium transition-colors hover:bg-white disabled:opacity-40"
          >
            Next
          </button>
        </footer>
      )}
    </section>
  );
}
