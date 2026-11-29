// Section tabs for the advisor ADVISING pages.
//
// The product has one tab language: the shared admin tab strip (`ADMIN_TAB_LIST_CLASS` +
// `adminTabClass`). The advisor pages used to hand-roll three different strips — an orange
// pill bar, a white segmented bar and a plain button row — so they read as three different
// products. This module exposes the shared strip plus the small filters that sit next to it
// on the same row, so every ADVISING page opens the same way.

import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';
import {
  ADMIN_TAB_ACTIVE_COUNT_CLASS,
  ADMIN_TAB_LIST_CLASS,
  adminTabClass,
  type AdminTabItem,
} from '@/modules/management/components/AdminTabBar';

export { ADMIN_TAB_LIST_CLASS, adminTabClass };

/**
 * A tab of an ADVISING page. `count` is the number of records behind the tab and
 * `badgeTone` mirrors the admin tab strip, so the two never drift apart.
 */
export interface AdvisorTabItem<T extends string = string> extends AdminTabItem<T> {}

/** The shared tab strip with the shared active state and the shared count badge. */
export function AdvisorTabBar<T extends string>({
  tabs,
  activeKey,
  onChange,
  ariaLabel,
}: {
  tabs: AdvisorTabItem<T>[];
  activeKey: T;
  onChange: (key: T) => void;
  ariaLabel: string;
}) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={ADMIN_TAB_LIST_CLASS}>
      {tabs.map(({ key, label, icon: Icon, count, badgeTone = 'slate' }) => {
        const active = activeKey === key;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(key)}
            className={adminTabClass(active)}
          >
            {Icon ? <Icon className="size-4" aria-hidden /> : null}
            {label}
            {count !== undefined ? (
              <span
                className={cn(
                  'rounded-sm px-1.5 py-px text-[11px] font-semibold tabular-nums',
                  active
                    ? ADMIN_TAB_ACTIVE_COUNT_CLASS
                    : count > 0
                      ? badgeClass(badgeTone)
                      : 'bg-line-soft text-ink-muted',
                )}
              >
                {count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function badgeClass(tone: NonNullable<AdminTabItem['badgeTone']>): string {
  switch (tone) {
    case 'orange':
      return 'bg-brand-soft-strong text-brand-ink';
    case 'emerald':
      return 'bg-emerald-50 text-emerald-700';
    case 'red':
      return 'bg-red-50 text-red-700';
    case 'amber':
      return 'bg-amber-50 text-amber-700';
    default:
      return 'bg-line-soft text-ink-muted';
  }
}

/**
 * The row that carries the tab strip and the page filters: tabs on the left, filters on the
 * right. It wraps on narrow screens so the tabs keep their full width on a phone.
 */
export function AdvisorTabRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', className)}>{children}</div>
  );
}
