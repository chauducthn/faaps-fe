import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  CaretDown,
  ChalkboardTeacher,
  ClockCounterClockwise,
  DownloadSimple,
  MagnifyingGlass,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { StaticTable, type StaticColumn } from '@/shared/components/common/table/StaticTable';
import { DataTablePagination } from '@/shared/components/common/data-table/DataTablePagination';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import { ADMIN_TAB_LIST_CLASS, adminTabClass } from './AdminTabBar';
import {
  advisingAnalyticsService,
  type AdvisingSessionRow,
  type AdvisorEffectiveness,
} from '@/modules/advising/services/advisingAnalyticsService';
import { AdvisingSessionDetailModal, AdvisorEffectivenessModal } from './AdvisingV2DetailModals';

const fmt = (value: number | null | undefined, digits = 1) => (value == null ? '—' : value.toFixed(digits));

const SELECT_CLASS =
  'h-9 appearance-none rounded-md border border-line bg-white pl-3 pr-8 text-[13px] font-medium ' +
  'text-ink-primary shadow-2xs transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';

const STATUS_TONE: Record<string, StatusPillTone> = {
  COMPLETED: 'success',
  ACCEPTED: 'brand',
  PENDING: 'warning',
  AWAITING_REPORT: 'warning',
  NO_SHOW: 'danger',
  REJECTED: 'danger',
  EXPIRED: 'neutral',
  CANCELLED: 'neutral',
};

type SortKey = 'completedSessions' | 'averageStudentRating' | 'improvedRate' | 'onTimeReportRate';

export function AdvisingV2AdminReports({ semesterId }: { semesterId: string }) {
  const [tab, setTab] = useState<'effectiveness' | 'sessions'>('effectiveness');
  const [search, setSearch] = useState('');
  const [advisorId, setAdvisorId] = useState('');
  const [mode, setMode] = useState('');
  const [status, setStatus] = useState('');
  const [advisorPage, setAdvisorPage] = useState(0);
  const [advisorPageSize, setAdvisorPageSize] = useState(10);
  const [page, setPage] = useState(0);
  const [sessionPageSize, setSessionPageSize] = useState(10);
  const [selected, setSelected] = useState<AdvisingSessionRow | null>(null);
  const [selectedAdvisor, setSelectedAdvisor] = useState<AdvisorEffectiveness | null>(null);
  const [sortBy, setSortBy] = useState<SortKey>('completedSessions');

  const advisors = useQuery({
    queryKey: ['admin', 'advisor-effectiveness', semesterId],
    queryFn: () => advisingAnalyticsService.effectiveness(semesterId || undefined),
  });
  const sessions = useQuery({
    queryKey: ['admin', 'advising-v2-sessions', semesterId, advisorId, mode, status, page, sessionPageSize],
    queryFn: () =>
      advisingAnalyticsService.sessions({
        semesterId: semesterId || undefined,
        advisorId: advisorId || undefined,
        mode: mode || undefined,
        status: status || undefined,
        page,
        size: sessionPageSize,
      }),
    enabled: tab === 'sessions',
  });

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
    } catch {
      toast.error('Could not export appointment effectiveness.');
    }
  };

  const sortedAdvisors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...(advisors.data ?? [])]
      .filter((r) => !q || r.advisorName.toLowerCase().includes(q) || r.email.toLowerCase().includes(q))
      .sort((a, b) => (b[sortBy] ?? -1) - (a[sortBy] ?? -1));
  }, [advisors.data, search, sortBy]);

  const advisorColumns: StaticColumn<AdvisorEffectiveness>[] = useMemo(() => [
    {
      key: 'advisor', header: 'Advisor',
      render: (row) => (
        <button type="button" onClick={() => setSelectedAdvisor(row)} className="text-left group">
          <span className="font-semibold text-ink-primary group-hover:text-brand">{row.advisorName}</span>
          <span className="block text-xs text-ink-muted">{row.email}</span>
        </button>
      ),
    },
    { key: 'totalSessions', header: 'Sessions', align: 'right', render: (r) => <span className="tabular-nums">{r.totalSessions}</span> },
    { key: 'completedSessions', header: 'Completed', align: 'right', render: (r) => <span className="font-semibold tabular-nums text-emerald-700">{r.completedSessions}</span> },
    { key: 'averageStudentRating', header: 'Student Rating', align: 'right', render: (r) => <span className="tabular-nums">{r.averageStudentRating == null ? '—' : `${fmt(r.averageStudentRating)} / 5`}</span> },
    { key: 'improvedRate', header: 'Improved', align: 'right', render: (r) => <span className="tabular-nums text-emerald-700">{fmt(r.improvedRate)}%</span> },
    { key: 'declinedRate', header: 'Declined', align: 'right', render: (r) => <span className={r.declinedRate > 0 ? 'tabular-nums text-red-700' : 'tabular-nums text-ink-subtle'}>{fmt(r.declinedRate)}%</span> },
    { key: 'noShowRate', header: 'No-show', align: 'right', render: (r) => <span className={r.noShowRate > 0 ? 'tabular-nums text-amber-700' : 'tabular-nums text-ink-subtle'}>{fmt(r.noShowRate)}%</span> },
    { key: 'averageConfirmHours', header: 'Confirm Time', align: 'right', render: (r) => <span className="tabular-nums">{fmt(r.averageConfirmHours)} h</span> },
    { key: 'onTimeReportRate', header: 'Report ≤ 48h', align: 'right', render: (r) => <span className="tabular-nums">{fmt(r.onTimeReportRate)}%</span> },
    {
      key: 'actions', header: '', align: 'right',
      render: (r) => (
        <button type="button" onClick={() => setSelectedAdvisor(r)} className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-soft">
          Details <ArrowUpRight className="size-3.5" aria-hidden />
        </button>
      ),
    },
  ], []);

  const sessionColumns: StaticColumn<AdvisingSessionRow>[] = useMemo(() => [
    {
      key: 'time', header: 'Scheduled',
      render: (row) => (
        <button type="button" onClick={() => setSelected(row)} className="font-semibold tabular-nums text-brand hover:underline">
          {new Date(row.scheduledAt).toLocaleString()}
        </button>
      ),
    },
    { key: 'student', header: 'Student', render: (r) => <span className="font-medium text-ink-primary">{r.studentName}</span> },
    { key: 'advisor', header: 'Advisor', render: (r) => r.advisorName },
    { key: 'mode', header: 'Mode', render: (r) => <span className="rounded-sm bg-surface-page px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary">{r.consultationMode ?? '—'}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusPill tone={STATUS_TONE[r.status] ?? 'neutral'}>{r.status.replaceAll('_', ' ')}</StatusPill> },
    { key: 'ratings', header: 'Ratings (S / A)', align: 'right', render: (r) => <span className="tabular-nums">{r.studentRating ?? '—'} / {r.advisorRating ?? '—'}</span> },
  ], []);

  const advisorTotalPages = Math.max(1, Math.ceil(sortedAdvisors.length / advisorPageSize));
  const safeAdvisorPage = Math.min(advisorPage, advisorTotalPages - 1);
  const pagedAdvisors = useMemo(
    () => sortedAdvisors.slice(safeAdvisorPage * advisorPageSize, (safeAdvisorPage + 1) * advisorPageSize),
    [sortedAdvisors, safeAdvisorPage, advisorPageSize],
  );
  const sessionTotal = sessions.data?.totalElements ?? 0;
  const sessionRows = sessions.data?.content ?? [];
  const totalPages = Math.max(1, sessions.data?.totalPages ?? 1);

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Appointment effectiveness</h2>
          <p className="text-xs text-ink-muted">Ratings, follow-up student outcomes, and individual sessions</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Appointment report view" className={ADMIN_TAB_LIST_CLASS}>
            <button type="button" role="tab" aria-selected={tab === 'effectiveness'} onClick={() => setTab('effectiveness')} className={adminTabClass(tab === 'effectiveness')}>
              <ChalkboardTeacher className="size-4" aria-hidden /> Advisor effectiveness
            </button>
            <button type="button" role="tab" aria-selected={tab === 'sessions'} onClick={() => setTab('sessions')} className={adminTabClass(tab === 'sessions')}>
              <ClockCounterClockwise className="size-4" aria-hidden /> Sessions
            </button>
          </div>
          <button type="button" onClick={() => void exportExcel()} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3.5 text-[13px] font-semibold text-white shadow-2xs transition-colors hover:bg-brand-hover">
            <DownloadSimple className="size-4" aria-hidden /> Export Excel
          </button>
        </div>
      </div>

      {tab === 'effectiveness' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line-soft bg-surface-page/50 px-4 py-2.5">
            <div className="relative w-full sm:w-64">
              <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
              <input value={search} onChange={(e) => { setSearch(e.target.value); setAdvisorPage(0); }} placeholder="Search advisor..." aria-label="Search advisor effectiveness"
                className="h-9 w-full rounded-md border border-line bg-white pl-9 pr-3 text-[13px] text-ink-primary placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15" />
            </div>
            <div className="relative">
              <select aria-label="Sort advisor effectiveness" value={sortBy} onChange={(e) => { setSortBy(e.target.value as SortKey); setAdvisorPage(0); }} className={SELECT_CLASS}>
                <option value="completedSessions">Most completed</option>
                <option value="averageStudentRating">Highest student rating</option>
                <option value="improvedRate">Most improved</option>
                <option value="onTimeReportRate">Reports on time</option>
              </select>
              <CaretDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
            </div>
          </div>

          <StaticTable
            columns={advisorColumns}
            rows={pagedAdvisors}
            rowKey={(r) => r.advisorId}
            loading={advisors.isLoading}
            error={advisors.isError ? 'Could not load advisor effectiveness metrics.' : undefined}
            onRetry={() => void advisors.refetch()}
            emptyTitle="No advisor metrics found"
            emptyDescription="Try selecting another semester or clearing the search filter."
            minWidth="860px"
          />

          <DataTablePagination
            totalRows={sortedAdvisors.length}
            firstRow={sortedAdvisors.length === 0 ? 0 : safeAdvisorPage * advisorPageSize + 1}
            lastRow={Math.min(sortedAdvisors.length, (safeAdvisorPage + 1) * advisorPageSize)}
            pageIndex={safeAdvisorPage}
            pageSize={advisorPageSize}
            totalPages={advisorTotalPages}
            pageSizes={[10, 25, 50]}
            showPageSizeSelect
            showPageJump
            canPreviousPage={safeAdvisorPage > 0}
            canNextPage={safeAdvisorPage + 1 < advisorTotalPages}
            onPageSizeChange={(size) => { setAdvisorPageSize(size); setAdvisorPage(0); }}
            onPageIndexChange={setAdvisorPage}
            onPreviousPage={() => setAdvisorPage(Math.max(0, safeAdvisorPage - 1))}
            onNextPage={() => setAdvisorPage(Math.min(advisorTotalPages - 1, safeAdvisorPage + 1))}
          />
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 border-b border-line-soft bg-surface-page/50 px-4 py-2.5">
            <div className="relative">
              <select aria-label="Filter advisor" value={advisorId} onChange={(e) => { setAdvisorId(e.target.value); setPage(0); }} className={SELECT_CLASS}>
                <option value="">All advisors</option>
                {advisors.data?.map((row) => <option key={row.advisorId} value={row.advisorId}>{row.advisorName}</option>)}
              </select>
              <CaretDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
            </div>
            <div className="relative">
              <select aria-label="Filter mode" value={mode} onChange={(e) => { setMode(e.target.value); setPage(0); }} className={SELECT_CLASS}>
                <option value="">All modes</option>
                {['CHAT', 'MEET', 'OFFLINE'].map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
              <CaretDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
            </div>
            <div className="relative">
              <select aria-label="Filter status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} className={SELECT_CLASS}>
                <option value="">All statuses</option>
                {['PENDING', 'ACCEPTED', 'AWAITING_REPORT', 'COMPLETED', 'NO_SHOW', 'REJECTED', 'EXPIRED', 'CANCELLED'].map((v) => (
                  <option key={v} value={v}>{v.replaceAll('_', ' ')}</option>
                ))}
              </select>
              <CaretDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
            </div>
          </div>

          <StaticTable
            columns={sessionColumns}
            rows={sessionRows}
            rowKey={(r) => r.id}
            loading={sessions.isLoading}
            error={sessions.isError ? 'Could not load advising sessions.' : undefined}
            onRetry={() => void sessions.refetch()}
            emptyTitle="No advising sessions found"
            emptyDescription="No sessions match the selected filters."
            minWidth="760px"
          />

          <DataTablePagination
            totalRows={sessionTotal}
            firstRow={sessionTotal === 0 ? 0 : page * sessionPageSize + 1}
            lastRow={Math.min(sessionTotal, page * sessionPageSize + sessionRows.length)}
            pageIndex={page}
            pageSize={sessionPageSize}
            totalPages={totalPages}
            pageSizes={[10, 25, 50]}
            showPageSizeSelect
            showPageJump
            canPreviousPage={page > 0}
            canNextPage={page + 1 < totalPages}
            onPageSizeChange={(size) => { setSessionPageSize(size); setPage(0); }}
            onPageIndexChange={setPage}
            onPreviousPage={() => setPage(Math.max(0, page - 1))}
            onNextPage={() => setPage(Math.min(totalPages - 1, page + 1))}
          />
        </>
      )}

      <AdvisorEffectivenessModal
        advisor={selectedAdvisor}
        semesterId={semesterId}
        onClose={() => setSelectedAdvisor(null)}
        onSelectSession={(row) => { setSelectedAdvisor(null); setSelected(row); }}
        onViewAllSessions={(id) => { setAdvisorId(id); setPage(0); setTab('sessions'); setSelectedAdvisor(null); }}
      />
      <AdvisingSessionDetailModal session={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
