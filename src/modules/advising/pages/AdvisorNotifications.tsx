// Advisor notifications page with unread filter and pagination.

import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowLeft, Bell, Checks as CheckCheck } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { Pagination } from '@/modules/management/components/Pagination';
import { useAdvisorNotificationList } from '../hooks/queries/useAdvisorQueries';
import {
  useMarkAdvisorNotificationRead,
  useMarkAllAdvisorNotificationsRead,
} from '../hooks/mutations/useAdvisingMutations';
import { advisorRequestLink, ticketIdFromActionUrl } from '../utils/ticketLink';
import type { StudentNotification } from '../types/advising';
import { AdvisorNotificationList } from '../components/AdvisorNotificationList';
import {
  studentSecondaryButtonClass,
  studentSegmentClass,
  studentSegmentListClass,
} from '@/shared/components/learning/studentStyles';

const PAGE_SIZE = 10;

export default function AdvisorNotifications() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const query = useAdvisorNotificationList({ unreadOnly, page, size: PAGE_SIZE });
  const markRead = useMarkAdvisorNotificationRead();
  const markAll = useMarkAllAdvisorNotificationsRead();

  const items: StudentNotification[] = query.data?.items ?? [];
  const total = query.data?.totalElements ?? 0;

  const setFilter = (value: boolean) => {
    setUnreadOnly(value);
    setPage(0);
  };

  const handleOpen = (item: StudentNotification) => {
    if (!item.isRead) markRead.mutate(item.id);
    if (!item.actionUrl?.startsWith('/advisor')) return;

    const ticketId = ticketIdFromActionUrl(item.actionUrl);
    navigate(ticketId ? advisorRequestLink(ticketId) : item.actionUrl);
  };

  return (
    <div className="w-full space-y-6 pb-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/advisor"
            className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-line bg-white text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary"
            aria-label="Back to overview"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </Link>
          <div>
            <h1 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ink-primary">
              <Bell className="size-5 text-brand" aria-hidden />
              Notifications
            </h1>
            <p className="text-[13px] text-ink-muted">
              Advising requests, appointments, study plan reviews and messages.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className={studentSegmentListClass}>
            <button
              type="button"
              onClick={() => setFilter(false)}
              aria-pressed={!unreadOnly}
              className={cn(studentSegmentClass(!unreadOnly), 'h-8 px-3 text-[13px]')}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter(true)}
              aria-pressed={unreadOnly}
              className={cn(studentSegmentClass(unreadOnly), 'h-8 px-3 text-[13px]')}
            >
              Unread
            </button>
          </div>

          <button
            type="button"
            onClick={() => markAll.mutate()}
            disabled={markAll.isPending || total === 0}
            className={cn(studentSecondaryButtonClass, 'h-8 px-3 text-[13px]')}
          >
            <CheckCheck className="size-4" aria-hidden />
            Mark all as read
          </button>
        </div>
      </div>

      <section className="overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
        <AdvisorNotificationList
          items={items}
          isLoading={query.isLoading}
          isError={query.isError}
          unreadOnly={unreadOnly}
          onRetry={() => query.refetch()}
          onOpen={handleOpen}
        />

        {total > PAGE_SIZE && (
          <div className="border-t border-line">
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              noun="notifications"
              onChange={setPage}
              bare
            />
          </div>
        )}
      </section>

      <p className="text-[12px] text-ink-muted">
        {unreadOnly
          ? `${total} unread notification${total === 1 ? '' : 's'}.`
          : `${total} notification${total === 1 ? '' : 's'} in total.`}
      </p>
    </div>
  );
}
