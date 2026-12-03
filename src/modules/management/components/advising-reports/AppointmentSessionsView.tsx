// Individual advising sessions, filtered and paginated on the server.

import { useMemo, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { StaticTable } from '@/shared/components/common/table/StaticTable';
import type { ClientPaginationState } from '@/shared/hooks/useClientPagination';
import {
  advisingAnalyticsService,
  type AdvisingSessionRow,
  type AdvisorEffectiveness,
} from '@/modules/advising/services/advisingAnalyticsService';
import { buildAppointmentSessionColumns } from './appointmentEffectivenessColumns';
import { REPORT_INPUT_CLASS, REPORT_TABLE_CLASS, ReportTablePanel } from './ReportTablePanel';

const MODES = ['CHAT', 'MEET', 'OFFLINE'];
const STATUSES = ['PENDING', 'ACCEPTED', 'AWAITING_REPORT', 'COMPLETED', 'NO_SHOW', 'REJECTED', 'EXPIRED', 'CANCELLED'];

interface AppointmentSessionsViewProps {
  semesterId: string;
  advisors: AdvisorEffectiveness[];
  advisorId: string;
  onAdvisorChange: (advisorId: string) => void;
  heading: ReactNode;
  controls: ReactNode;
  onSelectSession: (row: AdvisingSessionRow) => void;
}

export function AppointmentSessionsView(props: AppointmentSessionsViewProps) {
  const { semesterId, advisors, advisorId, onAdvisorChange, heading, controls, onSelectSession } = props;
  const [mode, setMode] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const sessions = useQuery({
    queryKey: ['admin', 'advising-v2-sessions', semesterId, advisorId, mode, status, page, size],
    queryFn: () =>
      advisingAnalyticsService.sessions({
        semesterId: semesterId || undefined,
        advisorId: advisorId || undefined,
        mode: mode || undefined,
        status: status || undefined,
        page,
        size,
      }),
  });

  const columns = useMemo(() => buildAppointmentSessionColumns(onSelectSession), [onSelectSession]);
  const rows = sessions.data?.content ?? [];
  const total = sessions.data?.totalElements ?? 0;
  const totalPages = Math.max(1, sessions.data?.totalPages ?? 1);

  const pagination: ClientPaginationState = {
    totalRows: total,
    firstRow: total === 0 ? 0 : page * size + 1,
    lastRow: Math.min(total, page * size + rows.length),
    pageIndex: page,
    pageSize: size,
    totalPages,
    canPreviousPage: page > 0,
    canNextPage: page + 1 < totalPages,
    onPageSizeChange: (next) => { setSize(next); setPage(0); },
    onPageIndexChange: (next) => setPage(Math.min(Math.max(0, next), totalPages - 1)),
    onPreviousPage: () => setPage(Math.max(0, page - 1)),
    onNextPage: () => setPage(Math.min(totalPages - 1, page + 1)),
  };

  const subbar = (
    <>
      <select aria-label="Filter advisor" value={advisorId} onChange={(e) => { onAdvisorChange(e.target.value); setPage(0); }}
        className={`${REPORT_INPUT_CLASS} max-w-60 font-medium`}>
        <option value="">All advisors</option>
        {advisors.map((row) => <option key={row.advisorId} value={row.advisorId}>{row.advisorName}</option>)}
      </select>
      <select aria-label="Filter mode" value={mode} onChange={(e) => { setMode(e.target.value); setPage(0); }}
        className={`${REPORT_INPUT_CLASS} font-medium`}>
        <option value="">All modes</option>
        {MODES.map((v) => <option key={v} value={v}>{v}</option>)}
      </select>
      <select aria-label="Filter status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}
        className={`${REPORT_INPUT_CLASS} font-medium`}>
        <option value="">All statuses</option>
        {STATUSES.map((v) => <option key={v} value={v}>{v.replaceAll('_', ' ')}</option>)}
      </select>
    </>
  );

  return (
    <ReportTablePanel heading={heading} controls={controls} subbar={subbar} pagination={pagination}>
      <StaticTable
        stickyHeader
        className={REPORT_TABLE_CLASS}
        minWidth="760px"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={sessions.isLoading}
        error={sessions.isError ? 'Could not load advising sessions.' : undefined}
        onRetry={() => void sessions.refetch()}
        emptyTitle="No advising sessions found"
        emptyDescription="No sessions match the selected filters."
      />
    </ReportTablePanel>
  );
}
