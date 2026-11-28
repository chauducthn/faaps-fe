// Notification list states and rows for AdvisorNotifications page.

import {
  Bell,
  ClipboardText as ClipboardCheck,
  Clock,
  Info,
  ChatCircle as MessageSquare,
  Warning as TriangleAlert,
  UserPlus,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { relativeTime } from './AdvisorNotificationBell';
import type { NotificationType, StudentNotification } from '../types/advising';

const NOTIFICATION_META: Record<NotificationType, { icon: PhosphorIcon; label: string; tone: string }> = {
  ADVISOR_REQUEST: { icon: UserPlus, label: 'Advising Request', tone: 'bg-brand-soft text-brand' },
  MESSAGE: { icon: MessageSquare, label: 'Message', tone: 'bg-emerald-50 text-emerald-600' },
  REMINDER: { icon: Clock, label: 'Reminder', tone: 'bg-amber-50 text-amber-600' },
  PLAN_STATUS: { icon: ClipboardCheck, label: 'Study Plan', tone: 'bg-surface-page text-ink-muted' },
  WARNING: { icon: TriangleAlert, label: 'Warning', tone: 'bg-red-50 text-red-600' },
  INFO: { icon: Info, label: 'Information', tone: 'bg-surface-page text-ink-muted' },
};

interface AdvisorNotificationListProps {
  items: StudentNotification[];
  isLoading: boolean;
  isError: boolean;
  unreadOnly: boolean;
  onRetry: () => void;
  onOpen: (item: StudentNotification) => void;
}

export function AdvisorNotificationList({
  items,
  isLoading,
  isError,
  unreadOnly,
  onRetry,
  onOpen,
}: AdvisorNotificationListProps) {
  if (isLoading) {
    return (
      <ul className="divide-y divide-line-soft">
        {Array.from({ length: 5 }).map((_, i) => (
          <li key={i} className="flex animate-pulse gap-3 px-5 py-4">
            <span className="size-9 shrink-0 rounded-md bg-surface-page" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/3 rounded bg-surface-page" />
              <div className="h-3 w-3/4 rounded bg-surface-page" />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-2 px-5 py-14 text-center">
        <span className="flex size-11 items-center justify-center rounded-lg bg-red-50 text-red-600">
          <TriangleAlert className="size-5" aria-hidden />
        </span>
        <p className="text-sm font-semibold text-ink-primary">Unable to load notifications</p>
        <p className="text-[13px] text-ink-muted">An error occurred while loading data.</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 rounded-md border border-line px-3 py-1.5 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary"
        >
          Try again
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-5 py-14 text-center">
        <span className="flex size-11 items-center justify-center rounded-lg bg-surface-page text-ink-subtle">
          <Bell className="size-5" aria-hidden />
        </span>
        <p className="text-sm font-semibold text-ink-primary">
          {unreadOnly ? 'No unread notifications' : 'No notifications yet'}
        </p>
        <p className="max-w-md text-[13px] text-ink-muted">
          {unreadOnly
            ? 'You have read every notification. Switch to “All” to see the full history.'
            : 'Notifications about advising requests, appointments, and study plan reviews will appear here.'}
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line-soft">
      {items.map((item) => {
        const meta = NOTIFICATION_META[item.notificationType] ?? NOTIFICATION_META.INFO;
        const Icon = meta.icon;
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onOpen(item)}
              className={cn(
                'flex w-full items-start gap-3 px-5 py-4 text-left transition-colors hover:bg-surface-hover',
                !item.isRead && 'bg-brand-soft/50',
              )}
            >
              <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-md', meta.tone)}>
                <Icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className={cn('text-sm text-ink-primary', item.isRead ? 'font-medium' : 'font-semibold')}>
                    {item.title}
                  </span>
                  <span className="rounded-sm bg-surface-page px-2 py-0.5 text-[10px] font-medium text-ink-muted ring-1 ring-inset ring-line">
                    {meta.label}
                  </span>
                  {!item.isRead && <span className="size-1.5 rounded-full bg-brand" aria-label="Unread" />}
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">{item.message}</p>
              </div>
              <span className="shrink-0 pt-1 text-[11px] text-ink-subtle">{relativeTime(item.createdAt)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
