// Charts and workload summary sections for AdvisorReports.

import { apiMessage } from '@/shared/lib/apiMessage';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import GpaTrendChart from './GpaTrendChart';
import StatusPieChart from './StatusPieChart';
import { ChartEmpty, ChartError, ChartSkeleton } from './ReportStates';
import type { AdvisorReportOverview, SemesterGpaPoint, StatusSlice } from '../../types/reports';

interface AdvisorReportsChartsProps {
  semesters: SemesterGpaPoint[] | undefined;
  trendLoading: boolean;
  trendFailed: boolean;
  trendError: unknown;
  onRetryTrend: () => void;
  slices: StatusSlice[];
  distLoading: boolean;
  distFailed: boolean;
  distError: unknown;
  onRetryDist: () => void;
}

export function AdvisorReportsCharts({
  semesters,
  trendLoading,
  trendFailed,
  trendError,
  onRetryTrend,
  slices,
  distLoading,
  distFailed,
  distError,
  onRetryDist,
}: AdvisorReportsChartsProps) {
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="rounded-lg border border-line bg-white p-6 shadow-2xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-ink-primary">GPA Trend</h2>
            <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink-muted">
              Average GPA of your students per semester.
            </p>
          </div>
          {semesters && semesters.length > 0 && <StatusPill tone="brand">{semesters.length} semesters</StatusPill>}
        </div>

        <div className="mt-6">
          {trendLoading && !semesters ? (
            <ChartSkeleton />
          ) : trendFailed ? (
            <ChartError message={apiMessage(trendError)} onRetry={onRetryTrend} />
          ) : (semesters?.length ?? 0) === 0 ? (
            <ChartEmpty message="There is no GPA data for your assigned students yet." />
          ) : (
            <GpaTrendChart semesters={semesters!} />
          )}
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white p-6 shadow-2xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-ink-primary">Status Distribution</h2>
            <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink-muted">
              How your students are spread across academic statuses.
            </p>
          </div>
          {slices.length > 0 && <StatusPill tone="brand">{slices.length} statuses</StatusPill>}
        </div>

        <div className="mt-6">
          {distLoading && slices.length === 0 ? (
            <ChartSkeleton />
          ) : distFailed ? (
            <ChartError message={apiMessage(distError)} onRetry={onRetryDist} />
          ) : slices.length === 0 ? (
            <ChartEmpty message="No student has been assigned yet, so there is no academic status data to summarise." />
          ) : (
            <StatusPieChart slices={slices} />
          )}
        </div>

        {slices.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4">
            {slices.map((s) => (
              <li key={s.status} className="flex items-center gap-2 text-sm font-medium text-ink-muted">
                <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
                {s.label}
                <span className="font-semibold tabular-nums text-ink-primary">{s.count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function AdvisorWorkloadSection({ overview }: { overview: AdvisorReportOverview }) {
  const items = [
    { label: 'Pending requests', value: overview.pendingRequests, tone: 'text-brand', bar: 'bg-brand' },
    { label: 'Open appointments', value: overview.openAppointments, tone: 'text-ink-primary', bar: 'bg-ink-subtle' },
    { label: 'Completed', value: overview.completedAppointments, tone: 'text-emerald-700', bar: 'bg-emerald-600' },
    { label: 'No-show', value: overview.noShowCount, tone: 'text-red-700', bar: 'bg-red-500' },
  ];

  return (
    <section className="rounded-lg border border-line bg-white p-6 shadow-2xs sm:p-8">
      <h2 className="text-lg font-semibold tracking-tight text-ink-primary">Advising Workload</h2>
      <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink-muted">
        Requests and appointments in the current period.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="rounded-md bg-surface-page p-5 ring-1 ring-inset ring-line">
            <div className="flex items-center gap-2.5">
              <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${item.bar}`} />
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">{item.label}</p>
            </div>
            <p className={`mt-2.5 text-[26px] font-semibold leading-none tabular-nums ${item.tone}`}>{item.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
