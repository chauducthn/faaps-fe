// Shared formatting helpers and plan list section for AdvisorStudyPlans.

import { BookOpenText as BookOpenCheck, Clock as Clock3 } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { StudyPlanSummary } from '../../types/study-plan';

export const STUDY_PLAN_STATUS_TONE: Record<string, StatusPillTone> = {
  SUBMITTED: 'brand',
  APPROVED: 'success',
  REJECTED: 'danger',
  NEEDS_REVISION: 'warning',
};

export const STUDY_PLAN_STATUS_LABEL: Record<string, string> = {
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  NEEDS_REVISION: 'Needs revision',
};

export function initialsOf(name: string | null | undefined) {
  return (name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function formatStudyPlanStamp(iso: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

interface StudyPlanListProps {
  items: StudyPlanSummary[];
  isLoading: boolean;
  isError: boolean;
  search: string;
  page: number;
  totalPages: number;
  onPageChange: (updater: (prev: number) => number) => void;
  onOpenReview: (id: string) => void;
  onRetry: () => void;
}

export function StudyPlanList({
  items,
  isLoading,
  isError,
  search,
  page,
  totalPages,
  onPageChange,
  onOpenReview,
  onRetry,
}: StudyPlanListProps) {
  return (
    <div>
      {isLoading ? (
        <ul className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="flex items-center gap-3 rounded-lg border border-line p-5">
              <span className="size-12 shrink-0 animate-pulse rounded-lg bg-surface-page" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-1/3 animate-pulse rounded bg-surface-page" />
                <div className="h-3 w-1/4 animate-pulse rounded bg-surface-page" />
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
        <p className="rounded-md bg-surface-page px-4 py-10 text-center text-sm font-medium text-ink-muted">
          {search.trim() ? 'No plans match your search.' : 'No study plans with this status.'}
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((plan) => {
            const needsAction = plan.status === 'SUBMITTED';
            return (
              <li
                key={plan.id}
                className={cn(
                  'flex flex-col gap-4 rounded-lg border bg-white p-5 transition-colors sm:flex-row sm:items-center',
                  needsAction ? 'border-brand/40' : 'border-line',
                )}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <span
                    aria-hidden
                    className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-ink-primary text-sm font-semibold text-surface-page"
                  >
                    {initialsOf(plan.studentName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-ink-primary">{plan.studentName ?? '—'}</p>
                    <p className="mt-0.5 truncate font-mono text-xs text-ink-secondary">
                      {plan.studentCode} · {plan.semesterCode} · v{plan.version}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusPill tone={STUDY_PLAN_STATUS_TONE[plan.status] ?? 'brand'}>
                        {STUDY_PLAN_STATUS_LABEL[plan.status] ?? plan.status}
                      </StatusPill>
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary">
                        <BookOpenCheck className="size-3.5 text-ink-subtle" aria-hidden />
                        {plan.totalCredits} credits
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted">
                        <Clock3 className="size-3.5" aria-hidden />
                        {formatStudyPlanStamp(plan.submittedAt)}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenReview(plan.id)}
                  className={cn(
                    'inline-flex h-10 shrink-0 items-center justify-center rounded-md px-5 text-sm font-semibold transition-colors',
                    needsAction
                      ? 'bg-brand text-white hover:bg-brand-hover'
                      : 'border border-line bg-white text-ink-secondary hover:border-brand/40 hover:text-brand',
                  )}
                >
                  {needsAction ? 'Review now' : 'View details'}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-between rounded-md bg-surface-page px-4 py-3 text-sm font-medium text-ink-secondary ring-1 ring-inset ring-line">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => onPageChange((v) => v - 1)}
            className="inline-flex h-9 items-center rounded-md px-4 font-medium transition-colors hover:bg-white disabled:opacity-40"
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
            className="inline-flex h-9 items-center rounded-md px-4 font-medium transition-colors hover:bg-white disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
