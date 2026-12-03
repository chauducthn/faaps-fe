// Status tabs above the advisor's assigned-student ticket table.

import { AdvisorTabBar } from './workspace/AdvisorTabBar';

export type RequestTabKey = 'PENDING' | 'IN_PROGRESS' | 'RESOLVED';

const TABS: { key: RequestTabKey; label: string }[] = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'RESOLVED', label: 'Resolved' },
];

interface RequestListToolbarProps {
  tab: RequestTabKey;
  onTab: (tab: RequestTabKey) => void;
}

export function RequestListToolbar({ tab, onTab }: RequestListToolbarProps) {
  return (
    <AdvisorTabBar
      ariaLabel="Request status"
      activeKey={tab}
      onChange={(next) => onTab(next as RequestTabKey)}
      tabs={TABS.map((t) => ({
        key: t.key,
        label: t.label,
        badgeTone: t.key === 'PENDING' ? ('orange' as const) : ('slate' as const),
      }))}
    />
  );
}
