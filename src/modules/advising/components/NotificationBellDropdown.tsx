// Dropdown panel for AdvisorNotificationBell.

import {
  Bell,
  Checks as CheckCheck,
  ClipboardText as ClipboardCheck,
  Clock,
  Info,
  ChatCircle as MessageSquare,
  Warning as TriangleAlert,
  UserPlus,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import { ADVISOR_NOTIFICATION_POLL_MS } from '../hooks/queries/useAdvisorQueries';
import type { NotificationType, StudentNotification } from '../types/advising';
import { cn } from '@/shared/lib/utils';

const NOTIFICATION_META: Record<NotificationType, { icon: PhosphorIcon; label: string; tone: string }> = {
  ADVISOR_REQUEST: { icon: UserPlus, label: 'Advising Request', tone: 'bg-brand-soft text-brand' },
  MESSAGE: { icon: MessageSquare, label: 'Message', tone: 'bg-emerald-50 text-emerald-600' },
  REMINDER: { icon: Clock, label: 'Reminder', tone: 'bg-amber-50 text-amber-600' },
  PLAN_STATUS: { icon: ClipboardCheck, label: 'Study Plan', tone: 'bg-surface-page text-ink-muted' },
  WARNING: { icon: TriangleAlert, label: 'Warning', tone: 'bg-red-50 text-red-600' },
  INFO: { icon: Info, label: 'Information', tone: 'bg-surface-page text-ink-muted' },
};

interface NotificationBellDropdownProps {
  items: StudentNotification[];
  unread: number;
  markAllPending: boolean;
  clearAllPending?: boolean;
  onMarkAll: () => void;
  onClearAll?: () => void;
  onSelect: (item: StudentNotification) => void;
  onViewAll: () => void;
  formatTime: (iso: string) => string;
}

export function NotificationBellDropdown({
  items,
  unread,
  markAllPending,
  clearAllPending = false,
  onMarkAll,
  onClearAll,
  onSelect,
  onViewAll,
  formatTime,
}: NotificationBellDropdownProps) {
  return (
    <div
      role="dialog"
      aria-label="Notifications"
      className={cn(
        'absolute right-0 top-full z-40 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden',
        'rounded-lg border border-line bg-white shadow-[0_8px_24px_rgba(0,0,0,0.08)]',
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
          Notifications
          {unread > 0 && (
            <span className="rounded-sm bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-ink ring-1 ring-inset ring-brand/20">
              {unread} new
            </span>
          )}
        </p>
        <div className="flex items-center gap-1.5">
          {unread > 0 && (
            <button
              type="button"
              onClick={onMarkAll}
              disabled={markAllPending}
              className="rounded-md px-2 py-1 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft disabled:opacity-50"
            >
              Mark all as read
            </button>
          )}
          {onClearAll && items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              disabled={clearAllPending}
              className="rounded-md px-2 py-1 text-xs font-semibold text-ink-muted transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
          <span className="flex size-11 items-center justify-center rounded-lg bg-surface-page text-ink-subtle">
            <Bell className="size-5" aria-hidden />
          </span>
          <p className="text-sm font-semibold text-ink-primary">No notifications yet</p>
          <p className="max-w-xs text-[13px] text-ink-muted">
            New advising requests, appointments, and messages will appear here.
          </p>
        </div>
      ) : (
        <ul className="max-h-96 divide-y divide-line-soft overflow-y-auto">
          {items.map((item) => {
            const meta = NOTIFICATION_META[item.notificationType] ?? NOTIFICATION_META.INFO;
            const Icon = meta.icon;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  className={cn(
                    'flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-hover',
                    !item.isRead && 'bg-brand-soft/50',
                  )}
                >
                  <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-md', meta.tone)}>
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className={cn(
                          'text-[13px] text-ink-primary',
                          item.isRead ? 'font-medium' : 'font-semibold',
                        )}
                      >
                        {item.title}
                      </span>
                      <span className="rounded-sm bg-surface-page px-2 py-0.5 text-[10px] font-medium text-ink-muted ring-1 ring-inset ring-line">
                        {meta.label}
                      </span>
                      {!item.isRead && <span className="size-1.5 rounded-full bg-brand" aria-label="Unread" />}
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-muted">{item.message}</span>
                  </span>
                  <span className="shrink-0 pt-0.5 text-[11px] text-ink-subtle">{formatTime(item.createdAt)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-line bg-surface-page px-3 py-2">
        <span className="text-[11px] text-ink-subtle">Updates every {ADVISOR_NOTIFICATION_POLL_MS / 1000}s</span>
        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-semibold text-brand transition-colors hover:bg-brand-soft"
        >
          View all
          <CheckCheck className="size-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
