// The Advisor "Advising Requests" page — contained 100vh layout following UI_RULES.md §7.
//
// Switches between Appointments and Tickets while keeping the tab bar and summary tiles fixed
// and scrolling only the working area inside `.admin-fill`.

import { useMemo, useState } from 'react';
import {
  CheckCircle as CircleCheckBig,
  Hourglass,
  Tray as Inbox,
  UsersThree as UsersRound,
} from '@phosphor-icons/react';
import { useSearchParams } from 'react-router';
import { RequestListTable, type RequestTabCounts } from '../components/RequestListTable';
import { AdvisorSearchField } from '../components/workspace/AdvisorFilters';
import { AdminStatTile, type AdminStatTone } from '../../management/components/AdminStatTile';
import { ADMIN_TAB_LIST_CLASS, adminTabClass } from '../../management/components/AdminTabBar';
import { AppointmentsTab } from '../components/appointments/AppointmentsTab';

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
    <div className="flex w-full flex-col gap-4">
      <div role="tablist" aria-label="Advising request type" className={`${ADMIN_TAB_LIST_CLASS} w-fit`}>
        {(['appointments', 'tickets'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() =>
              setParams((current) => {
                current.set('tab', tab);
                return current;
              })
            }
            className={adminTabClass(activeTab === tab)}
          >
            {tab === 'appointments' ? 'Appointments' : 'Tickets'}
          </button>
        ))}
      </div>

      {activeTab === 'appointments' ? (
        <AppointmentsTab />
      ) : (
        <>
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

          <section className="admin-fill overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
            <RequestListTable
              contained
              search={search.trim()}
              onCountsChange={setCounts}
              toolbarEnd={
                <AdvisorSearchField
                  value={search}
                  onChange={setSearch}
                  placeholder="Search by student, ID, or title..."
                  ariaLabel="Search requests"
                  className="w-full sm:w-64 lg:w-72"
                />
              }
            />
          </section>
        </>
      )}
    </div>
  );
}
