import type { ReactNode } from 'react';
import { BookBookmark, ChartLine, Check, Key, Plus, Sparkle as Sparkles } from '@phosphor-icons/react';
import { AdminStatTile } from '../../components/AdminStatTile';
import { ADMIN_TAB_LIST_CLASS, adminTabClass } from '../../components/AdminTabBar';

export { AiConfigFilterBar } from './AiConfigFilterBar';

export type AiSectionKey = 'configs' | 'knowledge' | 'performance';

/** AI Configuration, AI Knowledge and AI Performance live on one page, switched by these tabs. */
export function AiSectionTabs({ active, onChange }: { active: AiSectionKey; onChange: (next: AiSectionKey) => void }) {
  return (
    <div role="tablist" aria-label="AI sections" className={ADMIN_TAB_LIST_CLASS}>
      {(
        [
          ['configs', 'Configurations', Sparkles],
          ['knowledge', 'AI Knowledge', BookBookmark],
          ['performance', 'AI Performance', ChartLine],
        ] as const
      ).map(([key, label, Icon]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={active === key}
          onClick={() => onChange(key)}
          className={adminTabClass(active === key)}
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}

export function AiConfigTopBar({
  headerLeft,
  total,
  active,
  missingKey,
  shownCount,
  isFetching,
  status,
  onClearAll,
  onToggleActive,
  onCreate,
}: {
  headerLeft?: ReactNode;
  total?: number;
  active: number;
  missingKey: number;
  shownCount: number;
  isFetching: boolean;
  status: 'ALL' | 'ACTIVE' | 'INACTIVE';
  onClearAll: () => void;
  onToggleActive: () => void;
  onCreate: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>{headerLeft}</div>
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-brand px-3.5 text-[13px] font-semibold text-white shadow-2xs transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <Plus className="size-4" /> New configuration
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <AdminStatTile
          icon={<Sparkles className="size-4" />}
          label="Total configurations"
          value={total !== undefined ? String(total) : '—'}
          meta={isFetching ? 'Refreshing…' : `${shownCount} on page`}
          tone="neutral"
          active={status === 'ALL'}
          onClick={onClearAll}
        />
        <AdminStatTile
          icon={<Check className="size-4" />}
          label="Active on page"
          value={String(active)}
          meta="serving live traffic"
          tone="success"
          active={status === 'ACTIVE'}
          onClick={onToggleActive}
        />
        <AdminStatTile
          icon={<Key className="size-4" />}
          label="Missing API key"
          value={String(missingKey)}
          meta={missingKey > 0 ? 'cannot call the provider' : 'every config has a key'}
          tone={missingKey > 0 ? 'warning' : 'neutral'}
        />
      </div>
    </div>
  );
}
