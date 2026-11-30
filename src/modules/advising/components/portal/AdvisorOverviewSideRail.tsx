// Right-column panels for the 100vh Advisor Overview: risk distribution + scrollable at-risk queue.

import { Link } from 'react-router';
import { ArrowRight, CheckCircle as CheckCircle2, Warning as TriangleAlert } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { useAtRiskCounts } from '../../hooks/queries/useAtRiskCounts';
import { useAtRiskStudents } from '../../hooks/queries/useAtRiskStudents';
import type { RiskLevel } from '../../types/at-risk';

const RISK_LEVELS = [
  { key: 'high' as const, label: 'High', dot: 'bg-red-600', text: 'text-red-700', bar: 'bg-red-500' },
  { key: 'medium' as const, label: 'Medium', dot: 'bg-amber-600', text: 'text-amber-700', bar: 'bg-amber-500' },
  { key: 'low' as const, label: 'Low', dot: 'bg-ink-subtle', text: 'text-ink-secondary', bar: 'bg-ink-subtle' },
];

const LEVEL_CHIP: Record<RiskLevel, string> = {
  HIGH: 'bg-red-50 text-red-700 ring-red-200',
  MEDIUM: 'bg-amber-50 text-amber-700 ring-amber-200',
  LOW: 'bg-surface-page text-ink-secondary ring-line',
};

export function AdvisorRiskSummaryCard({ className }: { className?: string }) {
  const { data, isLoading, isError, refetch } = useAtRiskCounts();
  const max = Math.max(data?.high ?? 0, data?.medium ?? 0, data?.low ?? 0, 1);

  return (
    <section className={cn('rounded-lg border border-line bg-white p-4 shadow-2xs', className)}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <TriangleAlert className="size-4 text-brand" aria-hidden />
          <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Risk distribution</h2>
        </div>
        <Link to="/advisor/outreach" className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline">
          Outreach <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      {isLoading ? (
        <div className="mt-3 grid grid-cols-3 gap-2" aria-hidden>
          {[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-md bg-line-soft" />)}
        </div>
      ) : isError || !data ? (
        <div className="mt-3 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <span>Unable to load counts.</span>
          <button type="button" onClick={() => void refetch()} className="font-semibold underline">Retry</button>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {RISK_LEVELS.map((tier) => {
            const count = data[tier.key];
            const pct = count === 0 ? 0 : Math.max(10, Math.round((count / max) * 100));
            return (
              <div key={tier.key} className="rounded-md border border-line-soft bg-surface-page p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <span className={cn('size-2 rounded-full', tier.dot)} aria-hidden />
                  {tier.label}
                </div>
                <p className={cn('mt-1 text-lg font-semibold leading-none tabular-nums', tier.text)}>{count}</p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line-soft">
                  <div className={cn('h-full rounded-full', tier.bar)} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function AdvisorAtRiskListCard({
  onViewDetail,
  className,
}: {
  onViewDetail: (studentId: string) => void | Promise<void>;
  className?: string;
}) {
  const { data, isLoading, isError, refetch } = useAtRiskStudents();
  const students = data?.data ?? [];
  const total = data?.total ?? students.length;

  return (
    <section className={cn('flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs', className)}>
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line-soft px-4 py-3">
        <div className="flex items-center gap-1.5">
          <TriangleAlert className="size-4 text-brand" aria-hidden />
          <h2 className="text-sm font-semibold tracking-tight text-ink-primary">At-risk students</h2>
        </div>
        {!isLoading && !isError && total > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-sm bg-brand-soft px-1.5 text-[11px] font-semibold tabular-nums text-brand-ink">
            {total}
          </span>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-2 p-4" aria-hidden>
            {[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-md bg-line-soft" />)}
          </div>
        ) : isError ? (
          <div className="p-4 text-xs text-red-700">
            Unable to load at-risk students.{' '}
            <button type="button" onClick={() => void refetch()} className="font-semibold underline">Retry</button>
          </div>
        ) : students.length === 0 ? (
          <p className="flex items-center justify-center gap-1.5 px-4 py-8 text-xs font-medium text-ink-muted">
            <CheckCircle2 className="size-4 text-emerald-600" aria-hidden />
            No students are currently flagged
          </p>
        ) : (
          <ul className="divide-y divide-line-soft">
            {students.map((student) => (
              <li key={student.id}>
                <button
                  type="button"
                  onClick={() => void onViewDetail(student.id)}
                  className="flex w-full items-start justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-surface-hover"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-ink-primary">{student.fullName}</p>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-ink-subtle">
                      {student.studentCode}
                      {student.currentGpa != null ? ` · GPA ${student.currentGpa.toFixed(2)}` : ''}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-sm px-1.5 py-0.5 text-[10px] font-semibold uppercase ring-1 ring-inset',
                      LEVEL_CHIP[student.riskLevel],
                    )}
                  >
                    {student.riskLevel}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
