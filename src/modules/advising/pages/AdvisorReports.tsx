// Contained 100vh Advisor Reports & Analytics page: summary bar + Student Outcomes table + compact GPA Trend & Queue.

import { useMemo, useState } from 'react';
import { DownloadSimple as Download } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import { apiMessage } from '@/shared/lib/apiMessage';
import { cn } from '@/shared/lib/utils';
import {
  useAdvisorGpaTrend,
  useAdvisorReportOverview,
  useAdvisorSemesterReport,
  useAdvisorStatusDistribution,
} from '../hooks/queries/useAdvisorReports';
import { useOutreachSemesters } from '../hooks/queries/useOutreach';
import { advisingAnalyticsService } from '../services/advisingAnalyticsService';
import { STATUS_COLORS } from '../components/reports/StatusPieChart';
import GpaTrendChart from '../components/reports/GpaTrendChart';
import { ChartEmpty, ChartError, ChartSkeleton } from '../components/reports/ReportStates';
import { exportAdvisorReportsCsv } from '../components/reports/exportAdvisorReportsCsv';
import { AdvisorReportSummaryBar } from '../components/reports/AdvisorReportSummaryBar';
import { AdvisorWaitingContactCard } from '../components/reports/AdvisorWaitingContactCard';
import { AdvisorOutcomesPane } from '../components/reports/AdvisorOutcomesPane';
import type { StatusSlice } from '../types/reports';

const STATUS_ORDER = [
  'ACTIVE', 'PROBATION', 'SUSPENDED', 'GRADUATED', 'WITHDRAWN', 'LEAVE_OF_ABSENCE',
] as const;

export default function AdvisorReports() {
  const [semesterId, setSemesterId] = useState('');

  const overviewQuery = useAdvisorReportOverview();
  const trendQuery = useAdvisorGpaTrend();
  const distributionQuery = useAdvisorStatusDistribution();
  const semestersQuery = useOutreachSemesters();
  const semesterReportQuery = useAdvisorSemesterReport(semesterId);
  const activityQuery = useQuery({
    queryKey: ['advisor', 'advising-activity', semesterId],
    queryFn: () => advisingAnalyticsService.activity(semesterId || undefined),
  });

  const overview = overviewQuery.data;

  const slices: StatusSlice[] = useMemo(() => {
    const dist = distributionQuery.data;
    if (!dist) return [];
    const total = Object.values(dist).reduce<number>((sum, n) => sum + (n ?? 0), 0);
    if (total === 0) return [];
    const keys = [
      ...STATUS_ORDER.filter((s) => s in dist),
      ...Object.keys(dist).filter((k) => !STATUS_ORDER.includes(k as (typeof STATUS_ORDER)[number])),
    ];
    return keys
      .map((status) => {
        const count = dist[status] ?? 0;
        const meta = STATUS_COLORS[status] ?? { color: 'var(--ink-subtle)', label: status };
        return { status, label: meta.label, count, percent: Math.round((count / total) * 100), color: meta.color };
      })
      .filter((s) => s.count > 0);
  }, [distributionQuery.data]);

  const trendFailed = trendQuery.isError && !trendQuery.data;
  const semesters = trendQuery.data?.semesters;

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        <select
          aria-label="Report semester"
          value={semesterId}
          onChange={(e) => setSemesterId(e.target.value)}
          className={cn(
            'h-9 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-ink-primary',
            'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15',
          )}
        >
          <option value="">Current semester</option>
          {(semestersQuery.data ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} — {s.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => exportAdvisorReportsCsv(overview, slices, semesters)}
          disabled={!overview}
          className={cn(
            'inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-brand px-3.5 text-xs font-semibold',
            'text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
          )}
        >
          <Download className="size-4" aria-hidden />
          Export CSV
        </button>
      </div>

      {overviewQuery.isError && !overview ? (
        <InlineAlert tone="error" role="alert">
          Could not load the overview figures.{' '}
          <button type="button" onClick={() => void overviewQuery.refetch()} className="font-semibold underline">
            Retry
          </button>
        </InlineAlert>
      ) : (
        <AdvisorReportSummaryBar
          overview={overview}
          semester={semesterReportQuery.data}
          isLoading={overviewQuery.isLoading || semesterReportQuery.isLoading}
        />
      )}

      <div className="admin-fill">
        <div
          className={cn(
            'grid h-full min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]',
            '2xl:grid-cols-[minmax(0,1fr)_380px] xl:grid-rows-[minmax(0,1fr)]',
          )}
        >
          <AdvisorOutcomesPane semesterId={semesterId} />

          <div className="flex min-h-0 flex-col gap-4">
            <section className="flex shrink-0 flex-col overflow-hidden rounded-lg border border-line bg-white p-3.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-ink-primary">GPA Trend</h2>
                {semesters && semesters.length > 0 && (
                  <StatusPill tone="brand">{semesters.length} sem</StatusPill>
                )}
              </div>

              <div className="mt-2">
                {trendQuery.isLoading && !semesters ? (
                  <ChartSkeleton />
                ) : trendFailed ? (
                  <ChartError message={apiMessage(trendQuery.error)} onRetry={() => void trendQuery.refetch()} />
                ) : (semesters?.length ?? 0) === 0 ? (
                  <ChartEmpty message="No GPA data yet." />
                ) : (
                  <GpaTrendChart semesters={semesters!} className="h-[165px] w-full" />
                )}
              </div>

              {slices.length > 0 && (
                <ul className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line-soft pt-2">
                  {slices.map((s) => (
                    <li key={s.status} className="flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                      <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: s.color }} />
                      {s.label}
                      <span className="font-semibold tabular-nums text-ink-primary">{s.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <AdvisorWaitingContactCard
              semester={semesterReportQuery.data}
              activity={activityQuery.data}
              isLoading={semesterReportQuery.isLoading}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
