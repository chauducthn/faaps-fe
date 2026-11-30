// Heading and metric tiles of the advisor dashboard calendar.
//
// The tiles reuse the shared AdminStatTile so the dashboard metrics and the calendar
// metrics share one visual language.

import { CalendarCheck, CheckCircle as CircleCheckBig, Clock as Clock3, Hourglass } from '@phosphor-icons/react';
import { AdminStatTile, type AdminStatTone } from '../../../management/components/AdminStatTile';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';

const ACTIVE_STATUSES: AdvisorAppointment['status'][] = ['PENDING', 'ACCEPTED'];

interface AdvisorCalendarStatsProps {
  appointments: AdvisorAppointment[];
  isLoading: boolean;
}

export function AdvisorCalendarStats({ appointments, isLoading }: AdvisorCalendarStatsProps) {
  const upcoming = appointments.filter((a) => ACTIVE_STATUSES.includes(a.status)).length;
  const pending = appointments.filter((a) => a.status === 'PENDING').length;
  const completed = appointments.filter((a) => a.status === 'COMPLETED').length;

  const tiles: { label: string; meta: string; value: number; icon: typeof Clock3; tone: AdminStatTone }[] = [
    { label: 'This week', meta: 'scheduled sessions', value: appointments.length, icon: CalendarCheck, tone: 'brand' },
    { label: 'Upcoming', meta: 'still ahead', value: upcoming, icon: Clock3, tone: 'neutral' },
    { label: 'Pending', meta: 'needs response', value: pending, icon: Hourglass, tone: 'warning' },
    { label: 'Completed', meta: 'done', value: completed, icon: CircleCheckBig, tone: 'success' },
  ];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight text-ink-primary">Booking calendar</h2>
          <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink-muted">
            Your sessions for the selected week. Open a session to accept, reject or complete it.
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {tiles.map((t) => (
          <AdminStatTile
            key={t.label}
            icon={<t.icon aria-hidden />}
            label={t.label}
            value={String(t.value)}
            meta={t.meta}
            tone={t.tone}
            isLoading={isLoading}
          />
        ))}
      </div>
    </>
  );
}
