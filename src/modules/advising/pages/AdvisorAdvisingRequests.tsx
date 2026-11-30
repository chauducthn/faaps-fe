// The Advisor "Advising Requests" page — the shared ticket queue.
//
// It follows the admin list-page anatomy: a section label with the page title, a row of stat
// tiles that double as filters, and one card holding the search field, the status tabs, the
// table and the pagination. Only the table area scrolls.

import { useMemo, useState } from 'react';
import { CheckCircle as CircleCheckBig, Hourglass, Tray as Inbox, UsersThree as UsersRound } from '@phosphor-icons/react';
import { RequestListTable, type RequestTabCounts } from '../components/RequestListTable';
import { AdvisorPageHeader } from '../components/workspace/AdvisorPageHeader';
import { AdvisorSearchField } from '../components/workspace/AdvisorFilters';
import { AdminStatTile, type AdminStatTone } from '../../management/components/AdminStatTile';
import { AppointmentsTab } from '../components/appointments/AppointmentsTab';
import { useSearchParams } from 'react-router';

const EMPTY_COUNTS: RequestTabCounts = { pending: 0, inProgress: 0, resolved: 0 };

export default function AdvisorAdvisingRequests() {
  const [params, setParams] = useSearchParams();
  const activeTab = params.get('tab') === 'tickets' ? 'tickets' : 'appointments';
  const [search, setSearch] = useState('');
  const [counts, setCounts] = useState<RequestTabCounts>(EMPTY_COUNTS);

  const stats = useMemo(
    () => [
      {
        label: 'Total',
        value: counts.pending + counts.inProgress + counts.resolved,
        sub: 'all requests',
        icon: UsersRound,
        tone: 'neutral' as AdminStatTone,
      },
      {
        label: 'Pending',
        value: counts.pending,
        sub: 'in the queue',
        icon: Inbox,
        tone: 'brand' as AdminStatTone,
      },
      {
        label: 'In progress',
        value: counts.inProgress,
        sub: 'claimed by an advisor',
        icon: Hourglass,
        tone: 'warning' as AdminStatTone,
      },
      {
        label: 'Resolved',
        value: counts.resolved,
        sub: 'completed',
        icon: CircleCheckBig,
        tone: 'success' as AdminStatTone,
      },
    ],
    [counts],
  );

  return (
    <div className="flex w-full flex-col gap-4 pb-4">
      <AdvisorPageHeader
        eyebrow="Advising · Queue"
        title="Advising Requests"
        description="Every advisor sees the requests in the shared queue — claim the ones you want to help with."
      />

      <div role="tablist" aria-label="Advising request type" className="flex w-fit items-center gap-1 rounded-md border border-line bg-surface-page p-1">
        {(['appointments', 'tickets'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => setParams((current) => { current.set('tab', tab); return current; })}
            className={`h-8 rounded-md px-3 text-xs font-semibold transition-colors motion-reduce:transition-none ${activeTab === tab ? 'bg-white text-ink-primary shadow-2xs' : 'text-ink-muted hover:text-ink-primary'}`}
          >
            {tab === 'appointments' ? 'Appointments' : 'Tickets'}
          </button>
        ))}
      </div>

      {activeTab === 'appointments' ? <AppointmentsTab /> : <>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {stats.map((s) => (
          <AdminStatTile
            key={s.label}
            icon={<s.icon aria-hidden />}
            label={s.label}
            value={String(s.value)}
            meta={s.sub}
            tone={s.tone}
          />
        ))}
      </div>

      <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
        <div className="flex flex-wrap items-center gap-2 border-b border-line-soft bg-surface-page/50 px-4 py-3 lg:flex-nowrap">
          <AdvisorSearchField
            value={search}
            onChange={setSearch}
            placeholder="Search by student, ID, or title..."
            ariaLabel="Search requests"
            className="lg:max-w-xs"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <RequestListTable search={search.trim()} onCountsChange={setCounts} />
        </div>
      </section>
      </>}
    </div>
  );
}
