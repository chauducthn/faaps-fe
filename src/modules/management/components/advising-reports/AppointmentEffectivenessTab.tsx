// Appointment effectiveness tab: per-advisor outcome metrics, or the individual sessions behind them.

import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChalkboardTeacher, ClockCounterClockwise, DownloadSimple, MagnifyingGlass } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { StaticTable } from '@/shared/components/common/table/StaticTable';
import { useClientPagination } from '@/shared/hooks/useClientPagination';
import {
  advisingAnalyticsService,
  type AdvisingSessionRow,
  type AdvisorEffectiveness,
} from '@/modules/advising/services/advisingAnalyticsService';
import { ADMIN_TAB_LIST_CLASS, adminTabClass } from '../AdminTabBar';
import { AdvisingSessionDetailModal, AdvisorEffectivenessModal } from '../AdvisingV2DetailModals';
import { buildAppointmentAdvisorColumns } from './appointmentEffectivenessColumns';
import { AppointmentSessionsView } from './AppointmentSessionsView';
import { REPORT_INPUT_CLASS, REPORT_TABLE_CLASS, ReportPanelTitle, ReportTablePanel } from './ReportTablePanel';

type View = 'advisors' | 'sessions';
type SortKey = 'completedSessions' | 'averageStudentRating' | 'improvedRate' | 'onTimeReportRate';

export function AppointmentEffectivenessTab({ semesterId }: { semesterId: string }) {
  const [view, setView] = useState<View>('advisors');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('completedSessions');
  const [sessionAdvisorId, setSessionAdvisorId] = useState('');
  const [selectedSession, setSelectedSession] = useState<AdvisingSessionRow | null>(null);
  const [selectedAdvisor, setSelectedAdvisor] = useState<AdvisorEffectiveness | null>(null);

  const advisors = useQuery({
    queryKey: ['admin', 'advisor-effectiveness', semesterId],
    queryFn: () => advisingAnalyticsService.effectiveness(semesterId || undefined),
  });

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (advisors.data ?? [])
      .filter((r) => !q || r.advisorName.toLowerCase().includes(q) || r.email.toLowerCase().includes(q))
      .sort((a, b) => (b[sortBy] ?? -1) - (a[sortBy] ?? -1));
  }, [advisors.data, search, sortBy]);

  const { pageRows, pagination, resetPage } = useClientPagination(sorted, 10);
  const advisorColumns = useMemo(() => buildAppointmentAdvisorColumns(setSelectedAdvisor), []);
  const selectSession = useCallback((row: AdvisingSessionRow) => setSelectedSession(row), []);

  const exportExcel = async () => {
    try {
      const blob = await advisingAnalyticsService.exportExcel(semesterId || undefined);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'faaps-advising-effectiveness.xlsx';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      toast.success('Appointment effectiveness exported to Excel.');
    } catch (error) {
      console.error('Appointment effectiveness export failed', error);
      toast.error('Could not export appointment effectiveness.');
    }
  };

  const heading = (
    <>
      <ReportPanelTitle icon={<ChalkboardTeacher aria-hidden />} title="Appointment effectiveness" hint="Ratings and follow-up outcomes" />
      <div role="tablist" aria-label="Appointment report view" className={ADMIN_TAB_LIST_CLASS}>
        <button type="button" role="tab" aria-selected={view === 'advisors'} onClick={() => setView('advisors')} className={adminTabClass(view === 'advisors')}>
          <ChalkboardTeacher className="size-4" aria-hidden /> By advisor
        </button>
        <button type="button" role="tab" aria-selected={view === 'sessions'} onClick={() => setView('sessions')} className={adminTabClass(view === 'sessions')}>
          <ClockCounterClockwise className="size-4" aria-hidden /> Sessions
        </button>
      </div>
    </>
  );

  const exportButton = (
    <button type="button" onClick={() => void exportExcel()}
      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-[13px] font-semibold text-ink-secondary shadow-2xs transition-colors hover:bg-surface-hover">
      <DownloadSimple className="size-4" aria-hidden /> Export Excel
    </button>
  );

  const advisorControls = (
    <>
      <label className="relative w-56">
        <MagnifyingGlass className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
        <input value={search} onChange={(e) => { setSearch(e.target.value); resetPage(); }} placeholder="Search advisor..."
          aria-label="Search advisor effectiveness" className={`${REPORT_INPUT_CLASS} w-full pl-8`} />
      </label>
      <select aria-label="Sort advisor effectiveness" value={sortBy} className={`${REPORT_INPUT_CLASS} font-medium`}
        onChange={(e) => { setSortBy(e.target.value as SortKey); resetPage(); }}>
        <option value="completedSessions">Most completed</option>
        <option value="averageStudentRating">Highest student rating</option>
        <option value="improvedRate">Most improved</option>
        <option value="onTimeReportRate">Reports on time</option>
      </select>
      {exportButton}
    </>
  );

  return (
    <>
      {view === 'advisors' ? (
        <ReportTablePanel heading={heading} controls={advisorControls} pagination={pagination}>
          <StaticTable
            stickyHeader
            className={REPORT_TABLE_CLASS}
            minWidth="900px"
            columns={advisorColumns}
            rows={pageRows}
            rowKey={(r) => r.advisorId}
            loading={advisors.isLoading}
            error={advisors.isError ? 'Could not load advisor effectiveness metrics.' : undefined}
            onRetry={() => void advisors.refetch()}
            emptyTitle="No advisor metrics found"
            emptyDescription="Try selecting another semester or clearing the search filter."
          />
        </ReportTablePanel>
      ) : (
        <AppointmentSessionsView
          semesterId={semesterId}
          advisors={advisors.data ?? []}
          advisorId={sessionAdvisorId}
          onAdvisorChange={setSessionAdvisorId}
          heading={heading}
          controls={exportButton}
          onSelectSession={selectSession}
        />
      )}
      <AdvisorEffectivenessModal
        advisor={selectedAdvisor}
        semesterId={semesterId}
        onClose={() => setSelectedAdvisor(null)}
        onSelectSession={(row) => { setSelectedAdvisor(null); setSelectedSession(row); }}
        onViewAllSessions={(id) => { setSessionAdvisorId(id); setView('sessions'); setSelectedAdvisor(null); }}
      />
      <AdvisingSessionDetailModal session={selectedSession} onClose={() => setSelectedSession(null)} />
    </>
  );
}
