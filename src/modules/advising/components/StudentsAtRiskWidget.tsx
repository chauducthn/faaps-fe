// Risk distribution widget for the Advisor Overview.
//
// The top layer of the widget is a count strip by risk level (high red, medium amber, low
// neutral): big tabular numbers and a proportional bar, so the levels compare at a glance
// before any text is read.
//
// Data: GET /api/advisor/at-risk-students/counts
//        -> { high: number, medium: number, low: number, total: number }

import { Link } from 'react-router';
import { ArrowRight, Warning as TriangleAlert } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { useAtRiskCounts } from '../hooks/queries/useAtRiskCounts';
import type { AtRiskCounts } from '../types/at-risk';

/**
 * The color of the warning strip.
 * Each level carries three things at once: background, large number, and proportional bar —
 * readable by eye before the text is read.
 */
const RISK_TONES = [
  {
    key: 'high' as const,
    label: 'High',
    description: 'Needs immediate contact',
    number: 'text-red-700',
    surface: 'bg-red-50 ring-red-200',
    bar: 'bg-red-500',
    dot: 'bg-red-600',
  },
  {
    key: 'medium' as const,
    label: 'Medium',
    description: 'Schedule a meeting',
    number: 'text-amber-700',
    surface: 'bg-amber-50 ring-amber-200',
    bar: 'bg-amber-500',
    dot: 'bg-amber-600',
  },
  {
    key: 'low' as const,
    label: 'Low',
    description: 'Monitor',
    number: 'text-ink-secondary',
    surface: 'bg-surface-page ring-line',
    bar: 'bg-ink-subtle',
    dot: 'bg-ink-subtle',
  },
];

/** Skeleton for the warning strip — keeps the real height so the layout does not jump. */
function CountsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4" aria-hidden>
      {RISK_TONES.map((tone) => (
        <div key={tone.key} className="rounded-lg bg-surface-page p-4 ring-1 ring-inset ring-line sm:p-5">
          <div className="flex items-center gap-2">
            <span className="size-2.5 animate-pulse rounded-full bg-line" />
            <span className="h-3 w-14 animate-pulse rounded bg-line" />
          </div>
          <div className="mt-3 h-9 w-12 animate-pulse rounded-md bg-line" />
          <div className="mt-3 h-2 w-full animate-pulse rounded-full bg-line" />
          <div className="mt-2.5 h-3 w-24 animate-pulse rounded bg-line" />
        </div>
      ))}
    </div>
  );
}

/**
 * Count strip by risk level.
 * Responsive: 1 column on narrow screens, 3 columns from the `sm` breakpoint.
 * The bar uses the max of the three levels so they can be compared with each other.
 */
function RiskCountsStrip({ counts }: { counts: AtRiskCounts }) {
  const max = Math.max(counts.high, counts.medium, counts.low, 1);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
      {RISK_TONES.map((tone) => {
        const value = counts[tone.key];
        const pct = Math.round((value / max) * 100);
        return (
          <div key={tone.key} className={cn('rounded-lg p-4 ring-1 ring-inset sm:p-5', tone.surface)}>
            <div className="flex items-center gap-2">
              <span className={cn('size-2.5 shrink-0 rounded-full', tone.dot)} aria-hidden />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-secondary">
                {tone.label}
              </span>
            </div>

            <p className={cn('mt-2 text-[34px] font-semibold leading-none tabular-nums', tone.number)}>{value}</p>

            {/* Proportional bar: compares the three levels fast without reading the numbers. */}
            <div
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/70"
              role="img"
              aria-label={`${tone.label}: ${value} students`}
            >
              <span
                className={cn('block h-full rounded-full transition-[width] duration-500 ease-out', tone.bar)}
                style={{ width: `${pct}%` }}
              />
            </div>

            <p className="mt-2.5 text-sm font-medium text-ink-muted">{tone.description}</p>
          </div>
        );
      })}
    </div>
  );
}

export function StudentsAtRiskWidget() {
  const { data: counts, isLoading, isError, refetch } = useAtRiskCounts();

  const loading = isLoading && !counts;
  const failed = isError && !counts;

  return (
    <section className="rounded-lg border border-line bg-white p-6 shadow-2xs sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ink-primary">
            <TriangleAlert className="size-5 shrink-0 text-brand" aria-hidden />
            Students at risk
          </h2>
          <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink-muted">
            Distribution by academic warning level across the students you advise.
          </p>
        </div>

        {/* The "My Students" page was removed from the menu, so the CTA points at the ticket queue. */}
        <Link
          to="/advisor/advising-requests"
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md border border-line bg-white px-4 text-[13px] font-medium text-ink-secondary transition-colors hover:border-brand/40 hover:text-brand"
        >
          View requests
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      <div className="mt-6">
        {loading ? (
          <CountsSkeleton />
        ) : failed ? (
          <InlineAlert tone="error" role="alert">
            <span className="flex flex-wrap items-center gap-3">
              Could not load the warning counts by level.
              <button type="button" onClick={() => void refetch()} className="font-semibold underline">
                Retry
              </button>
            </span>
          </InlineAlert>
        ) : counts ? (
          <>
            <RiskCountsStrip counts={counts} />
            <p className="mt-3 text-sm font-medium text-ink-muted">
              <span className="font-semibold tabular-nums text-ink-primary">{counts.total}</span> students are
              currently flagged.
              {counts.high > 0 ? (
                <>
                  {' '}
                  <span className="font-semibold text-red-700">{counts.high} high</span> need handling first.
                </>
              ) : null}
            </p>
          </>
        ) : null}
      </div>
    </section>
  );
}
