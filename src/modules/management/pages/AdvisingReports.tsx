import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowsClockwise, CaretDown, ChalkboardTeacher, ChartLineUp, DownloadSimple, SpinnerGap, Users,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { apiMessage } from '@/shared/lib/apiMessage';
import { AdminTabBar } from '../components/AdminTabBar';
import { advisingReportService } from '../services/advising-report.service';
import { AdvisingOverviewTiles } from '../components/advising-reports/AdvisingOverviewTiles';
import { AdvisorBreakdownTab } from '../components/advising-reports/AdvisorBreakdownTab';
import { AppointmentEffectivenessTab } from '../components/advising-reports/AppointmentEffectivenessTab';
import { SemesterTrendPanel } from '../components/advising-reports/SemesterTrendPanel';

type ReportTab = 'advisors' | 'appointments' | 'trend';

const SELECT_CLASS =
  'h-9 w-full appearance-none truncate rounded-md border border-line bg-white pl-3 pr-8 ' +
  'text-[13px] font-medium text-ink-secondary hover:border-ink-subtle/50 ' +
  'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';

const OUTLINE_BUTTON_CLASS =
  'inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-[13px] font-medium ' +
  'text-ink-secondary shadow-2xs hover:bg-surface-hover disabled:opacity-60';

export default function AdvisingReports() {
  const queryClient = useQueryClient();
  const [semesterId, setSemesterId] = useState('');
  const [tab, setTab] = useState<ReportTab>('advisors');
  const [isExporting, setIsExporting] = useState(false);

  const semestersQuery = useQuery({ queryKey: ['admin', 'semesters'], queryFn: advisingReportService.getSemesters });
  const overviewQuery = useQuery({
    queryKey: ['admin', 'advising-reports', 'overview', semesterId],
    queryFn: () => advisingReportService.getOverview(semesterId || undefined),
  });
  const advisorsQuery = useQuery({
    queryKey: ['admin', 'advising-reports', 'by-advisor', semesterId],
    queryFn: () => advisingReportService.getByAdvisor(semesterId || undefined),
  });
  const trendQuery = useQuery({
    queryKey: ['admin', 'advising-reports', 'semester-trend'],
    queryFn: () => advisingReportService.getSemesterTrend(8),
    enabled: tab === 'trend',
  });

  const semesters = Array.isArray(semestersQuery.data) ? semestersQuery.data : [];
  const advisorRows = useMemo(() => (Array.isArray(advisorsQuery.data) ? advisorsQuery.data : []), [advisorsQuery.data]);
  const refreshing = overviewQuery.isFetching || advisorsQuery.isFetching;

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'advising-reports'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'advisor-effectiveness'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'advising-v2-sessions'] });
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const blob = await advisingReportService.exportCsv(semesterId || undefined);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `faaps-advising-report-${overviewQuery.data?.semesterCode ?? 'all'}.csv`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      toast.success('Advising report exported to CSV.');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setIsExporting(false);
    }
  };

  const actions = (
    <>
      <div className="relative w-[196px]">
        <select aria-label="Filter by semester" value={semesterId} onChange={(e) => setSemesterId(e.target.value)} className={SELECT_CLASS}>
          <option value="">All semesters</option>
          {semesters.map((sem) => <option key={sem.id} value={sem.id}>{sem.code} — {sem.name}</option>)}
        </select>
        <CaretDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
      </div>
      <button type="button" onClick={refreshAll} disabled={refreshing} aria-label="Refresh report" className={OUTLINE_BUTTON_CLASS}>
        <ArrowsClockwise className={refreshing ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => void handleExport()}
        disabled={isExporting || overviewQuery.isLoading}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-brand px-3.5 text-[13px] font-semibold text-white shadow-2xs hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-55"
      >
        {isExporting ? <SpinnerGap className="size-4 animate-spin" aria-hidden /> : <DownloadSimple className="size-4" aria-hidden />}
        Export CSV
      </button>
    </>
  );

  return (
    <div className="flex w-full flex-col gap-3">
      <AdminTabBar
        ariaLabel="Advising report sections"
        activeKey={tab}
        onChange={setTab}
        tabs={[
          { key: 'advisors', label: 'Advisor effectiveness breakdown', icon: Users, count: advisorRows.length, badgeTone: 'slate' },
          { key: 'appointments', label: 'Appointment effectiveness', icon: ChalkboardTeacher },
          { key: 'trend', label: 'By semester', icon: ChartLineUp },
        ]}
        actions={actions}
      />

      <AdvisingOverviewTiles overview={overviewQuery.data} loading={overviewQuery.isLoading} />

      {overviewQuery.isError && (
        <div role="alert" className="flex shrink-0 items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700">
          Could not load advising overview metrics.
          <button type="button" onClick={() => void overviewQuery.refetch()} className="font-semibold hover:underline">Retry</button>
        </div>
      )}

      {tab === 'advisors' && (
        <AdvisorBreakdownTab
          rows={advisorRows}
          isLoading={advisorsQuery.isLoading}
          isError={advisorsQuery.isError}
          onRetry={() => void advisorsQuery.refetch()}
        />
      )}
      {tab === 'appointments' && <AppointmentEffectivenessTab semesterId={semesterId} />}
      {tab === 'trend' && (
        <SemesterTrendPanel
          rows={trendQuery.data ?? []}
          loading={trendQuery.isLoading}
          failed={trendQuery.isError}
          onRetry={() => void trendQuery.refetch()}
        />
      )}
    </div>
  );
}
