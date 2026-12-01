// Right-column 100vh card: flagged students waiting for contact + compact advising quality metrics.

import { Link } from 'react-router';
import { ArrowRight, CheckCircle } from '@phosphor-icons/react';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import type { AdvisingActivity } from '../../services/advisingAnalyticsService';
import type { AdvisorSemesterReport } from '../../types/reports';
import type { RiskReason } from '../../types/at-risk';
import { RISK_REASON } from '../outreach/outreachFormat';

const fmt = (value: number | null | undefined, digits = 1) =>
  value == null ? '—' : value.toFixed(digits);

interface AdvisorWaitingContactCardProps {
  semester: AdvisorSemesterReport | undefined;
  activity: AdvisingActivity | undefined;
  isLoading: boolean;
}

export function AdvisorWaitingContactCard({
  semester,
  activity,
  isLoading,
}: AdvisorWaitingContactCardProps) {
  const outstanding = semester?.outstanding ?? [];
  const metrics = [
    { label: 'Rating', value: fmt(activity?.averageStudentRating) },
    { label: 'Reports ≤48h', value: activity ? `${fmt(activity.onTimeReportRate)}%` : '—' },
    { label: 'Confirm time', value: activity ? `${fmt(activity.averageConfirmHours)}h` : '—' },
    { label: 'No-show', value: activity ? `${fmt(activity.noShowRate)}%` : '—' },
  ];

  return (
    <section className="flex min-h-[18rem] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs xl:min-h-0">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line-soft px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Waiting for contact</h2>
          {outstanding.length > 0 && (
            <span className="rounded-sm bg-brand-soft px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-brand-ink">
              {outstanding.length}
            </span>
          )}
        </div>
        <Link
          to="/advisor/outreach"
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink hover:underline"
        >
          Open list <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {isLoading && !semester ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse rounded-md bg-surface-page" />
            ))}
          </div>
        ) : outstanding.length === 0 ? (
          <p className="flex h-full items-center justify-center gap-1.5 px-4 py-10 text-xs text-ink-muted">
            <CheckCircle className="size-4 text-emerald-600" aria-hidden /> Every flagged student was contacted.
          </p>
        ) : (
          <ul className="divide-y divide-line-soft">
            {outstanding.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-ink-primary">
                    {s.fullName ?? s.studentCode}
                  </span>
                  <span className="block truncate text-[11px] text-ink-muted">
                    {s.studentCode} ·{' '}
                    {s.reasons.map((r) => RISK_REASON[r as RiskReason]?.short ?? r).join(', ')}
                  </span>
                </span>
                <StatusPill tone={s.riskLevel === 'HIGH' ? 'danger' : 'warning'}>
                  {s.riskLevel.toLowerCase()}
                </StatusPill>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-px border-t border-line bg-line">
        {metrics.map((m) => (
          <div key={m.label} className="bg-surface-page px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              {m.label}
            </p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-ink-primary">{m.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
