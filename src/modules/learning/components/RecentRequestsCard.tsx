// The latest advising requests of the student on the dashboard.

import { Link } from 'react-router';
import { cn } from '@/shared/lib/utils';
import { RequestStatusBadge } from '../../advising/components/RequestStatusBadge';
import type { AdvisingRequest } from '../../advising/types/advising';
import {
  studentCardFillClass,
  studentDividerClass,
  studentEyebrowClass,
  studentSecondaryButtonClass,
} from '@/shared/components/learning/studentStyles';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });

export function RecentRequestsCard({
  requests,
  isLoading,
}: {
  requests: AdvisingRequest[] | undefined;
  isLoading: boolean;
}) {
  const latest = [...(requests ?? [])]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3);

  return (
    <section className={cn(studentCardFillClass, 'p-4')}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={studentEyebrowClass}>Recent Advising Requests</h2>
        <Link to="/student/advising-requests" className="text-xs font-semibold text-brand-ink hover:underline">
          View all
        </Link>
      </div>

      {isLoading ? (
        <div className="mt-3.5 space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-4 w-full animate-pulse rounded-sm bg-line-soft" />
          ))}
        </div>
      ) : latest.length === 0 ? (
        <div className="mt-3.5 flex flex-col items-center gap-2 py-4 text-center">
          <p className="text-sm font-semibold text-ink-primary">No requests yet</p>
          <Link to="/student/advising-requests" className={studentSecondaryButtonClass}>
            Send a request
          </Link>
        </div>
      ) : (
        <ul className={cn('mt-3', studentDividerClass)}>
          {latest.map((request) => (
            <li key={request.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-ink-primary">{request.title}</p>
                <p className="text-xs text-ink-subtle">{formatDate(request.createdAt)}</p>
              </div>
              <RequestStatusBadge status={request.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
