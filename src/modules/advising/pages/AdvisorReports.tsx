// Advisor Reports & Analytics page with KPI overview, charts, and CSV export.

import { useMemo, useState } from 'react';
import {
  DownloadSimple as Download,
  GraduationCap,
  Warning as TriangleAlert,
  UserCheck,
  UsersThree as UsersRound,
} from '@phosphor-icons/react';
import {
  useAdvisorGpaTrend,
  useAdvisorReportOverview,
  useAdvisorStatusDistribution,
} from '../hooks/queries/useAdvisorReports';
import { STATUS_COLORS } from '../components/reports/StatusPieChart';
import { ReportKpiCard, ReportKpiSkeleton, type ReportKpi } from '../components/reports/ReportKpiCard';
import { AdvisorReportsCharts, AdvisorWorkloadSection } from '../components/reports/AdvisorReportsCharts';
import { exportAdvisorReportsCsv } from '../components/reports/exportAdvisorReportsCsv';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { AdvisorSemesterSection } from '../components/reports/AdvisorSemesterSection';
import { AdvisorPageHeader } from '../components/workspace/AdvisorPageHeader';
import type { StatusSlice } from '../types/reports';
import { AdvisingV2Analytics } from '../components/reports/AdvisingV2Analytics';

const STATUS_ORDER = [
  'ACTIVE',
  'PROBATION',
  'SUSPENDED',
  'GRADUATED',
  'WITHDRAWN',
  'LEAVE_OF_ABSENCE',
] as const;

export default function AdvisorReports() {
  const overviewQuery = useAdvisorReportOverview();
  const trendQuery = useAdvisorGpaTrend();
  const distributionQuery = useAdvisorStatusDistribution();
  const [semesterId, setSemesterId] = useState('');

  const overview = overviewQuery.data;

  const kpis: ReportKpi[] = useMemo(
    () => [
      {
        label: 'Assigned Students',
        value: String(overview?.totalStudents ?? 0),
        sub: 'total students',
        icon: UsersRound,
        tone: 'neutral',
      },
      {
        label: 'Active',
        value: String(overview?.activeStudents ?? 0),
        sub: 'studying normally',
        icon: UserCheck,
        tone: 'success',
      },
      {
        label: 'At Risk',
        value: String(overview?.atRiskStudents ?? 0),
        sub: 'probation / suspended',
        icon: TriangleAlert,
        tone: 'danger',
      },
      {
        label: 'Avg GPA',
        value: overview ? overview.avgGpa.toFixed(2) : '0.00',
        sub: 'cohort average',
        icon: GraduationCap,
        tone: 'brand',
      },
    ],
    [overview],
  );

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
        return {
          status,
          label: meta.label,
          count,
          percent: total > 0 ? Math.round((count / total) * 100) : 0,
          color: meta.color,
        };
      })
      .filter((s) => s.count > 0);
  }, [distributionQuery.data]);

  const overviewFailed = overviewQuery.isError && !overview;
  const trendFailed = trendQuery.isError && !trendQuery.data;
  const distributionFailed = distributionQuery.isError && !distributionQuery.data;

  return (
    <div className="w-full space-y-6 pb-4">
      <AdvisorPageHeader
        eyebrow="Advising · Reports"
        title="Reports & Analytics"
        description={
          overview
            ? `${overview.totalStudents} assigned students · avg GPA ${overview.avgGpa.toFixed(2)} · ${overview.atRiskStudents} at risk`
            : 'Academic standing across the students you advise.'
        }
        actions={
          <button
            type="button"
            onClick={() => exportAdvisorReportsCsv(overview, slices, trendQuery.data?.semesters)}
            disabled={!overview}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-brand px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <Download className="size-4" aria-hidden />
            Export CSV
          </button>
        }
      />

      {overviewQuery.isLoading && !overview ? (
        <ReportKpiSkeleton />
      ) : overviewFailed ? (
        <InlineAlert tone="error" role="alert">
          Could not load the overview figures.{' '}
          <button type="button" onClick={() => void overviewQuery.refetch()} className="font-semibold underline">
            Retry
          </button>
        </InlineAlert>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpis.map((k) => (
            <ReportKpiCard key={k.label} kpi={k} />
          ))}
        </div>
      )}

      <AdvisorSemesterSection semesterId={semesterId} onSemesterChange={setSemesterId} />

      <AdvisingV2Analytics semesterId={semesterId} />

      <AdvisorReportsCharts
        semesters={trendQuery.data?.semesters}
        trendLoading={trendQuery.isLoading}
        trendFailed={trendFailed}
        trendError={trendQuery.error}
        onRetryTrend={() => void trendQuery.refetch()}
        slices={slices}
        distLoading={distributionQuery.isLoading}
        distFailed={distributionFailed}
        distError={distributionQuery.error}
        onRetryDist={() => void distributionQuery.refetch()}
      />

      {overview && <AdvisorWorkloadSection overview={overview} />}
    </div>
  );
}
