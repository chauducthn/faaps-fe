// Top 4-tile stat strip for Advisor Reports & Analytics using the shared AdminStatTile.

import {
  CalendarCheck,
  GraduationCap,
  ShieldWarning,
  UsersThree,
} from '@phosphor-icons/react';
import { AdminStatTile, type AdminStatTone } from '../../../management/components/AdminStatTile';
import type { AdvisorReportOverview, AdvisorSemesterReport } from '../../types/reports';

interface AdvisorReportSummaryBarProps {
  overview: AdvisorReportOverview | undefined;
  semester: AdvisorSemesterReport | undefined;
  isLoading: boolean;
}

export function AdvisorReportSummaryBar({
  overview,
  semester,
  isLoading,
}: AdvisorReportSummaryBarProps) {
  const sessions = semester?.sessions;
  const tiles: {
    label: string;
    value: string;
    meta: string;
    icon: typeof UsersThree;
    tone: AdminStatTone;
  }[] = [
    {
      label: 'Assigned students',
      value: overview ? String(overview.totalStudents) : '—',
      meta: overview ? `${overview.activeStudents} active · ${overview.atRiskStudents} at risk` : '',
      icon: UsersThree,
      tone: 'neutral',
    },
    {
      label: 'Cohort avg GPA',
      value: overview && overview.totalStudents > 0 ? overview.avgGpa.toFixed(2) : '—',
      meta: overview ? `${overview.pendingRequests} pending requests` : '',
      icon: GraduationCap,
      tone: 'brand',
    },
    {
      label: 'Flagged contacted',
      value: semester && semester.atRiskStudents > 0 ? `${semester.coverageRate}%` : '—',
      meta: !semester
        ? ''
        : semester.atRiskStudents > 0
          ? `${semester.contactedAtRisk}/${semester.atRiskStudents} at risk`
          : 'No at-risk students',
      icon: ShieldWarning,
      tone: 'warning',
    },
    {
      label: 'Advising sessions',
      value: sessions ? String(sessions.total) : '—',
      meta:
        sessions && semester
          ? `${semester.completedWithSummary} with summary · ${sessions.noShow} no-show`
          : '',
      icon: CalendarCheck,
      tone: 'success',
    },
  ];

  return (
    <div className="grid shrink-0 grid-cols-2 gap-2.5 lg:grid-cols-4">
      {tiles.map((tile) => {
        const Icon = tile.icon;
        return (
          <AdminStatTile
            key={tile.label}
            icon={<Icon aria-hidden />}
            label={tile.label}
            value={tile.value}
            meta={tile.meta}
            tone={tile.tone}
            isLoading={isLoading && !overview}
          />
        );
      })}
    </div>
  );
}
