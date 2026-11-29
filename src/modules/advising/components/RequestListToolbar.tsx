// Status tabs and the All / My Handled scope switch above the advisor ticket table.
//
// The tabs use the shared admin tab strip, so the advisor queue looks like every other list
// in the product. The scope switch is a two-state segmented control in the same row, not a
// second row of chips.

import { Users } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { AdvisorTabBar } from './workspace/AdvisorTabBar';
import type { AdvisingRequestScope } from '../types/advising';

export type RequestTabKey = 'PENDING' | 'IN_PROGRESS' | 'RESOLVED';

const TABS: { key: RequestTabKey; label: string }[] = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'RESOLVED', label: 'Resolved' },
];

/** MINE keeps the tickets the advisor holds or has replied in. */
const SCOPES: { key: AdvisingRequestScope; label: string }[] = [
  { key: 'ALL', label: 'All requests' },
  { key: 'MINE', label: 'My handled' },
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
      <AdvisorTabBar
        ariaLabel="Request status"
        activeKey={tab}
        onChange={onTab}
        tabs={TABS.map((t) => ({
          key: t.key,
          label: t.label,
          badgeTone: t.key === 'PENDING' ? ('orange' as const) : ('slate' as const),
        }))}
      />

      <div
        role="group"
        aria-label="Request scope"
        className="flex shrink-0 items-center gap-0.5 rounded-lg border border-line bg-surface-page p-0.5"
      >
        {SCOPES.map((s) => {
          const active = scope === s.key;
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={active}
              onClick={() => onScope(s.key)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition-colors',
                '[&>svg]:text-ink-subtle',
                active
                  ? 'bg-white text-ink-primary shadow-[0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-line [&>svg]:text-brand'
                  : 'text-ink-muted hover:text-ink-primary',
              )}
            >
              {s.key === 'MINE' ? <Users className="size-4" aria-hidden /> : null}
              {s.label}
            </button>
          );
        })}
      </div>
    </>
  );
}
