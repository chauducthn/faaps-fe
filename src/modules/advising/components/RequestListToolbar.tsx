// Status tabs and the All / My Handled scope switch above the advisor ticket table.

import { Users } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { studentChipActiveClass, studentChipClass, studentEyebrowClass, studentTabClass, studentTabListClass } from '@/shared/components/learning/studentStyles';
import type { AdvisingRequestScope } from '../types/advising';

export type RequestTabKey = 'PENDING' | 'IN_PROGRESS' | 'RESOLVED';

const TABS: { key: RequestTabKey; label: string }[] = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'RESOLVED', label: 'Resolved' },
];

/** MINE keeps the tickets the advisor holds or has replied in. */
const SCOPES: { key: AdvisingRequestScope; label: string }[] = [
  { key: 'ALL', label: 'All Requests' },
  { key: 'MINE', label: 'My Handled' },
];

interface RequestListToolbarProps {
  tab: RequestTabKey;
  scope: AdvisingRequestScope;
  onTab: (tab: RequestTabKey) => void;
  onScope: (scope: AdvisingRequestScope) => void;
}

export function RequestListToolbar({ tab, scope, onTab, onScope }: RequestListToolbarProps) {
  return (
    <>
      <div role="tablist" aria-label="Request status" className={studentTabListClass}>
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => onTab(t.key)}
            className={studentTabClass(tab === t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="group" aria-label="Request scope" className="mt-4 flex flex-wrap items-center gap-2">
        <span className={studentEyebrowClass}>Scope</span>
        {SCOPES.map((s) => (
          <button
            key={s.key}
            type="button"
            aria-pressed={scope === s.key}
            onClick={() => onScope(s.key)}
            className={cn(scope === s.key ? studentChipActiveClass : studentChipClass, 'h-8 px-3')}
          >
            {s.key === 'MINE' && <Users className="size-3.5" aria-hidden />}
            {s.label}
          </button>
        ))}
      </div>
    </>
  );
}
