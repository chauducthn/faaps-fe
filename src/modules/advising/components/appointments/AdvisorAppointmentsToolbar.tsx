// Filter bar of the advisor Appointments list view.
//
// The search box follows the admin appointment filter bar: a neutral input with a
// leading magnifier and a clear button. The period tabs are the shared admin tab
// strip, so the list reads like every other list in the product.

import { MagnifyingGlass as Search, X } from '@phosphor-icons/react';
import {
  ADMIN_TAB_LIST_CLASS,
  adminTabClass,
} from '../../../management/components/AdminTabBar';

export type AppointmentsListTab = 'upcoming' | 'history';

interface AdvisorAppointmentsToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  tab: AppointmentsListTab;
  onTabChange: (tab: AppointmentsListTab) => void;
  upcomingCount: number;
  historyCount: number;
}

export function AdvisorAppointmentsToolbar({
  search,
  onSearchChange,
  tab,
  onTabChange,
  upcomingCount,
  historyCount,
}: AdvisorAppointmentsToolbarProps) {
  const tabs: { key: AppointmentsListTab; label: string; count: number }[] = [
    { key: 'upcoming', label: 'Upcoming', count: upcomingCount },
    { key: 'history', label: 'History', count: historyCount },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line-soft bg-surface-page/50 px-4 py-3 lg:flex-nowrap">
      <div className="relative min-w-0 flex-1 basis-full lg:basis-auto">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
          aria-hidden
        />
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search student, ID, or reason..."
          aria-label="Search appointments"
          className="h-9 w-full rounded-lg border border-line bg-white pl-9 pr-7 text-[13px] text-ink-primary placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-subtle hover:text-ink-muted"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <div role="tablist" aria-label="Appointment period" className={ADMIN_TAB_LIST_CLASS}>
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(t.key)}
              className={adminTabClass(active)}
            >
              {t.label}
              <span
                className={
                  active
                    ? 'rounded-sm bg-brand-soft-strong px-1.5 py-px text-[11px] font-semibold tabular-nums text-brand-ink'
                    : 'rounded-sm bg-line-soft px-1.5 py-px text-[11px] font-semibold tabular-nums text-ink-muted'
                }
              >
                {t.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
