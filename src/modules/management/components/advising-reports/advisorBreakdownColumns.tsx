// Columns of the Advisor effectiveness breakdown table (workload, sessions and queue per advisor).

import { ArrowUpRight } from '@phosphor-icons/react';
import type { StaticColumn } from '@/shared/components/common/table/StaticTable';
import type { AdvisorEffectivenessRow } from '../../services/advising-report.service';

const num = (value: number, className = 'tabular-nums') => <span className={className}>{value}</span>;
const warnWhenPositive = (value: number, strong = false) =>
  num(value, value > 0 ? `tabular-nums text-amber-700${strong ? ' font-semibold' : ''}` : 'tabular-nums text-ink-subtle');

export function buildAdvisorBreakdownColumns(
  onOpenSessions: (advisorId: string) => void,
): StaticColumn<AdvisorEffectivenessRow>[] {
  return [
    {
      key: 'advisor',
      header: 'Advisor',
      render: (r) => (
        <span className="font-semibold text-ink-primary">
          {r.fullName}
          <span className="block text-xs font-normal text-ink-muted">{r.email}</span>
        </span>
      ),
    },
    { key: 'assigned', header: 'Assigned', align: 'right', render: (r) => num(r.assignedStudents) },
    {
      key: 'completed',
      header: 'Completed',
      align: 'right',
      render: (r) => num(r.completedSessions, 'font-semibold tabular-nums text-emerald-700'),
    },
    {
      key: 'rating',
      header: 'Student rating',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.studentRating == null ? '—' : `${r.studentRating.toFixed(2)} / 5`}</span>,
    },
    { key: 'noShow', header: 'No-show', align: 'right', render: (r) => warnWhenPositive(r.noShowSessions) },
    {
      key: 'timely',
      header: 'Reports ≤ 48h',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.timelyReports} / {r.completedForReports}</span>,
    },
    { key: 'email', header: 'Email outreach', align: 'right', render: (r) => num(r.emailOutreaches) },
    {
      key: 'pending',
      header: 'Pending',
      align: 'right',
      render: (r) => warnWhenPositive(r.pendingRequests, true),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={() => onOpenSessions(r.advisorId)}
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-soft"
        >
          Sessions <ArrowUpRight className="size-3.5" aria-hidden />
        </button>
      ),
    },
  ];
}
