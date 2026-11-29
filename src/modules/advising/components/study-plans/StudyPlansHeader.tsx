// Header, stat tiles and status filter bar for AdvisorStudyPlans.
//
// The status tabs use the shared admin tab strip, so the review queue matches every other
// list in the product. The tiles above repeat the same numbers: clicking a tile switches the
// tab, so the tile and the tab never disagree.

import { BookOpenText as BookOpenCheck, CheckCircle as CircleCheckBig, NotePencil as FileEdit, Tray as Inbox, Prohibit as CircleOff } from '@phosphor-icons/react';
import { AdminStatTile, type AdminStatTone } from '../../../management/components/AdminStatTile';
import { AdvisorTabBar } from '../workspace/AdvisorTabBar';

export type StudyPlanStatusFilter = 'SUBMITTED' | 'APPROVED' | 'NEEDS_REVISION' | 'REJECTED';

export const STUDY_PLAN_TABS: { key: StudyPlanStatusFilter; label: string; icon: typeof Inbox }[] = [
  { key: 'SUBMITTED', label: 'Submitted', icon: Inbox },
  { key: 'APPROVED', label: 'Approved', icon: CircleCheckBig },
  { key: 'NEEDS_REVISION', label: 'Needs revision', icon: FileEdit },
  { key: 'REJECTED', label: 'Rejected', icon: CircleOff },
];

interface StudyPlansCounts {
  total: number;
  submitted: number;
  approved: number;
  needsRevision: number;
  rejected: number;
}

export function StudyPlansHeader({
  counts,
  countsLoading,
  countsFailed,
  status,
  onStatusChange,
}: {
  counts: StudyPlansCounts | null;
  countsLoading: boolean;
  countsFailed: boolean;
  status: StudyPlanStatusFilter;
  onStatusChange: (status: StudyPlanStatusFilter) => void;
}) {
  const countValue = (value: number | undefined) =>
    countsLoading ? null : countsFailed ? '–' : String(value ?? 0);

  const tiles: {
    key: StudyPlanStatusFilter | 'TOTAL';
    label: string;
    value: string | null;
    sub: string;
    icon: typeof Inbox;
    tone: AdminStatTone;
  }[] = [
    {
      key: 'TOTAL',
      label: 'Total plans',
      value: countValue(counts?.total),
      sub: 'all semesters',
      icon: BookOpenCheck,
      tone: 'neutral',
    },
    {
      key: 'SUBMITTED',
      label: 'Submitted',
      value: countValue(counts?.submitted),
      sub: 'needs review',
      icon: Inbox,
      tone: 'brand',
    },
    {
      key: 'APPROVED',
      label: 'Approved',
      value: countValue(counts?.approved),
      sub: 'ready to go',
      icon: CircleCheckBig,
      tone: 'success',
    },
    {
      key: 'NEEDS_REVISION',
      label: 'Needs revision',
      value: countValue(counts?.needsRevision),
      sub: 'waiting on student',
      icon: FileEdit,
      tone: 'warning',
    },
    {
      key: 'REJECTED',
      label: 'Rejected',
      value: countValue(counts?.rejected),
      sub: 'plan declined',
      icon: CircleOff,
      tone: 'danger',
    },
  ];

  return (
    <div className="space-y-4">
      <AdvisorTabBar
        ariaLabel="Filter plans by status"
        activeKey={status}
        onChange={onStatusChange}
        tabs={STUDY_PLAN_TABS.map((t) => ({
          key: t.key,
          label: t.label,
          icon: t.icon,
          badgeTone:
            t.key === 'SUBMITTED'
              ? ('orange' as const)
              : t.key === 'APPROVED'
                ? ('emerald' as const)
                : t.key === 'REJECTED'
                  ? ('red' as const)
                  : ('amber' as const),
        }))}
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        {tiles.map((t) => (
          <AdminStatTile
            key={t.key}
            icon={<t.icon aria-hidden />}
            label={t.label}
            value={t.value ?? ''}
            meta={t.sub}
            tone={t.tone}
            isLoading={t.value === null}
            active={t.key !== 'TOTAL' && status === t.key}
            onClick={t.key === 'TOTAL' ? undefined : () => onStatusChange(t.key as StudyPlanStatusFilter)}
          />
        ))}
      </div>
    </div>
  );
}
