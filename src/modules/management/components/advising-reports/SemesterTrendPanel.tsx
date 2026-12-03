// School-wide advising activity across recent semesters: chart beside a scrollable table.

import { ChartLineUp } from '@phosphor-icons/react';
import { StaticTable, type StaticColumn } from '@/shared/components/common/table/StaticTable';
import { SemesterActivityChart } from '@/modules/advising/components/reports/SemesterActivityChart';
import type { SemesterActivity } from '@/modules/advising/types/reports';
import { ReportPanelTitle } from './ReportTablePanel';

const count = (value: number, className = 'tabular-nums') => <span className={className}>{value}</span>;

const TREND_COLUMNS: StaticColumn<SemesterActivity>[] = [
  {
    key: 'semester',
    header: 'Semester',
    render: (r) => (
      <span className="font-semibold text-ink-primary">
        {r.semesterCode}
        <span className="block text-xs font-normal text-ink-muted">{r.semesterName}</span>
      </span>
    ),
  },
  { key: 'total', header: 'Sessions', align: 'right', render: (r) => count(r.sessions.total, 'font-semibold tabular-nums') },
  { key: 'online', header: 'Online', align: 'right', render: (r) => count(r.sessions.online) },
  { key: 'offline', header: 'Offline', align: 'right', render: (r) => count(r.sessions.offline) },
  { key: 'email', header: 'Email', align: 'right', render: (r) => count(r.sessions.email) },
  { key: 'completed', header: 'Completed', align: 'right', render: (r) => count(r.sessions.completed, 'tabular-nums text-emerald-700') },
  {
    key: 'noShow',
    header: 'No-show',
    align: 'right',
    render: (r) => count(r.sessions.noShow, r.sessions.noShow > 0 ? 'tabular-nums text-red-700' : 'tabular-nums text-ink-subtle'),
  },
  { key: 'students', header: 'Students advised', align: 'right', render: (r) => count(r.studentsAdvised) },
  { key: 'flagged', header: 'Flagged', align: 'right', render: (r) => count(r.flaggedStudents) },
  { key: 'resolved', header: 'Requests resolved', align: 'right', render: (r) => count(r.requestsResolved) },
];

interface SemesterTrendPanelProps {
  rows: SemesterActivity[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
}

export function SemesterTrendPanel({ rows, loading, failed, onRetry }: SemesterTrendPanelProps) {
  return (
    <section className="admin-fill flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
      <div className="flex shrink-0 items-center gap-2 border-b border-line-soft px-4 py-2.5">
        <ReportPanelTitle
          icon={<ChartLineUp aria-hidden />}
          title="Advising activity by semester"
          hint={`School-wide, last ${rows.length || 8} semesters`}
        />
      </div>
      <div className="grid min-h-0 flex-1 gap-4 overflow-auto p-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="min-h-[220px]">
          {loading
            ? <div className="h-full min-h-[220px] animate-pulse rounded-md bg-surface-page" />
            : <SemesterActivityChart data={rows} height={240} />}
        </div>
        <StaticTable
          stickyHeader
          className="min-h-0 overflow-auto"
          columns={TREND_COLUMNS}
          rows={[...rows].reverse()}
          rowKey={(row) => row.semesterId}
          loading={loading}
          onRetry={onRetry}
          error={failed ? 'Could not load the semester trend.' : undefined}
        />
      </div>
    </section>
  );
}
