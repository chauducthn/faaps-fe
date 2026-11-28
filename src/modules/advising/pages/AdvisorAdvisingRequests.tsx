// src/pages/advising/AdvisorAdvisingRequests.tsx
// The Advisor "Advising Requests" page — matches the new Overview design:
// solid orange hero + white button + 4 stat tiles with a white section.

import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle as CircleCheckBig, ClipboardText as ClipboardList, Hourglass, Tray as Inbox, MagnifyingGlass as Search, UsersThree as UsersRound } from '@phosphor-icons/react';
import { Link } from 'react-router';
import { RequestListTable } from '../components/RequestListTable';
import { useAdvisorAdvisingRequests } from '../hooks/queries/useAdvisorQueries';
import { AdminStatTile, type AdminStatTone } from '../../management/components/AdminStatTile';

export default function AdvisorAdvisingRequests() {
  const [search, setSearch] = useState('');
  // No `advisorId` filter → every advisor sees the whole shared queue.
  const { data } = useAdvisorAdvisingRequests({});

  const stats = useMemo(() => {
    const all = data ?? [];
    return {
      total: all.length,
      pending: all.filter((r) => r.status === 'PENDING').length,
      inProgress: all.filter((r) => r.status === 'IN_PROGRESS').length,
      // "Resolved" covers both finished (RESOLVED) and cancelled (CANCELLED) tickets.
      resolved: all.filter((r) => r.status === 'RESOLVED' || r.status === 'CANCELLED').length,
    };
  }, [data]);

  const kpis: { label: string; value: string; sub: string; icon: typeof Inbox; tone: AdminStatTone }[] = [
    { label: 'Total', value: String(stats.total), sub: 'all requests', icon: UsersRound, tone: 'neutral' },
    { label: 'Pending', value: String(stats.pending), sub: 'in the queue', icon: Inbox, tone: 'brand' },
    { label: 'In progress', value: String(stats.inProgress), sub: 'claimed by an advisor', icon: Hourglass, tone: 'warning' },
    { label: 'Resolved', value: String(stats.resolved), sub: 'completed', icon: CircleCheckBig, tone: 'success' },
  ];

  return (
    <div className="w-full space-y-6 pb-4">
      {/* Hero — đồng bộ Overview */}
      <div className="relative overflow-hidden rounded-lg bg-brand px-6 py-7 text-white shadow-2xs sm:px-8 sm:py-8">
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-[26px] font-semibold leading-tight tracking-tight">
              <ClipboardList className="size-7" aria-hidden />
              Advising Requests
            </h1>
            <p className="mt-2 max-w-xl text-sm font-medium leading-relaxed text-white/90">
              {stats.pending > 0
                ? `${stats.pending} request${stats.pending === 1 ? '' : 's'} waiting in the queue — claim one to start replying to the student.`
                : 'The queue is empty. No requests are waiting!'}
            </p>
          </div>
          <Link
            to="/advisor"
            className="inline-flex h-10 cursor-pointer shrink-0 items-center justify-center gap-1.5 rounded-md bg-white px-5 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft"
          >
            Back to Overview <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>

      {/* KPI read-only — giống Overview */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((s) => (
          <AdminStatTile
            key={s.label}
            icon={<s.icon aria-hidden />}
            label={s.label}
            value={s.value}
            meta={s.sub}
            tone={s.tone}
          />
        ))}
      </div>

      <section className="rounded-lg border border-line bg-white p-6 shadow-2xs sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex h-10 w-full max-w-md items-center gap-2 rounded-md border border-line bg-white px-3.5 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
            <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student name, student ID, or title..."
              aria-label="Search requests"
              className="flex-1 bg-transparent text-sm font-medium text-ink-primary outline-none placeholder:font-normal placeholder:text-ink-subtle"
            />
          </label>
          {search.trim() !== '' && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="inline-flex h-10 cursor-pointer items-center rounded-md px-4 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-hover"
            >
              Clear search
            </button>
          )}
        </div>

        <div className="mt-6">
          <RequestListTable search={search.trim()} />
        </div>
      </section>
    </div>
  );
}
