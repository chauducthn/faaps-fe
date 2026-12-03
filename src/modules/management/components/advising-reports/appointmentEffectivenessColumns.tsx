// Column builders for the Appointment effectiveness tables (advisor metrics & sessions).

import { ArrowUpRight } from '@phosphor-icons/react';
import type { StaticColumn } from '@/shared/components/common/table/StaticTable';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { AdvisingSessionRow, AdvisorEffectiveness } from '@/modules/advising/services/advisingAnalyticsService';

const fmt = (value: number | null | undefined, digits = 1) => (value == null ? '—' : value.toFixed(digits));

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

export function buildAppointmentAdvisorColumns(
  onSelectAdvisor: (advisor: AdvisorEffectiveness) => void,
): StaticColumn<AdvisorEffectiveness>[] {
  return [
    {
      key: 'advisor',
      header: 'Advisor',
      render: (row) => (
        <button type="button" onClick={() => onSelectAdvisor(row)} className="group text-left">
          <span className="font-semibold text-ink-primary group-hover:text-brand">{row.advisorName}</span>
          <span className="block text-xs text-ink-muted">{row.email}</span>
        </button>
      ),
    },
    { key: 'totalSessions', header: 'Sessions', align: 'right', render: (r) => <span className="tabular-nums">{r.totalSessions}</span> },
    { key: 'completedSessions', header: 'Completed', align: 'right', render: (r) => <span className="font-semibold tabular-nums text-emerald-700">{r.completedSessions}</span> },
    {
      key: 'averageStudentRating',
      header: 'Student Rating',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.averageStudentRating == null ? '—' : `${fmt(r.averageStudentRating)} / 5`}</span>,
    },
    { key: 'improvedRate', header: 'Improved', align: 'right', render: (r) => <span className="tabular-nums text-emerald-700">{fmt(r.improvedRate)}%</span> },
    {
      key: 'declinedRate',
      header: 'Declined',
      align: 'right',
      render: (r) => <span className={r.declinedRate > 0 ? 'tabular-nums text-red-700' : 'tabular-nums text-ink-subtle'}>{fmt(r.declinedRate)}%</span>,
    },
    {
      key: 'noShowRate',
      header: 'No-show',
      align: 'right',
      render: (r) => <span className={r.noShowRate > 0 ? 'tabular-nums text-amber-700' : 'tabular-nums text-ink-subtle'}>{fmt(r.noShowRate)}%</span>,
    },
    { key: 'averageConfirmHours', header: 'Confirm Time', align: 'right', render: (r) => <span className="tabular-nums">{fmt(r.averageConfirmHours)} h</span> },
    { key: 'onTimeReportRate', header: 'Report <= 48h', align: 'right', render: (r) => <span className="tabular-nums">{fmt(r.onTimeReportRate)}%</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={() => onSelectAdvisor(r)}
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-soft"
        >
          Details <ArrowUpRight className="size-3.5" aria-hidden />
        </button>
      ),
    },
  ];
}

export function buildAppointmentSessionColumns(
  onSelectSession: (session: AdvisingSessionRow) => void,
): StaticColumn<AdvisingSessionRow>[] {
  return [
    {
      key: 'time',
      header: 'Scheduled',
      render: (row) => (
        <button type="button" onClick={() => onSelectSession(row)} className="font-semibold tabular-nums text-brand hover:underline">
          {new Date(row.scheduledAt).toLocaleString()}
        </button>
      ),
    },
    { key: 'student', header: 'Student', render: (r) => <span className="font-medium text-ink-primary">{r.studentName}</span> },
    { key: 'advisor', header: 'Advisor', render: (r) => r.advisorName },
    {
      key: 'mode',
      header: 'Mode',
      render: (r) => <span className="rounded-sm bg-surface-page px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary">{r.consultationMode ?? '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusPill tone={STATUS_TONE[r.status] ?? 'neutral'}>{r.status.replaceAll('_', ' ')}</StatusPill>,
    },
    {
      key: 'ratings',
      header: 'Ratings (S / A)',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums">
          {r.studentRating ?? '—'} / {r.advisorRating ?? '—'}
        </span>
      ),
    },
  ];
}
