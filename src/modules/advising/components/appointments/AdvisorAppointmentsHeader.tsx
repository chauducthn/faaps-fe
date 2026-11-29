// Header of the advisor Appointments page: page title, KPI tiles and the calendar/list switch.
//
// The header follows the admin list-page anatomy (section label + title on the left,
// page actions on the right) and the shared AdminStatTile for the metrics, so the
// advisor workspace reads like the rest of the product.

import {
  CalendarBlank as CalendarDays,
  CalendarCheck,
  CheckCircle as CircleCheckBig,
  Clock as Clock3,
  ListDashes as LayoutList,
  Hourglass,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { AdminStatTile, type AdminStatTone } from '../../../management/components/AdminStatTile';

export type AppointmentsViewMode = 'calendar' | 'list';

interface AdvisorAppointmentsHeaderProps {
  view: AppointmentsViewMode;
  onViewChange: (view: AppointmentsViewMode) => void;
  stats: { total: number; upcoming: number; pending: number; completed: number };
  isLoading: boolean;
}

export function AdvisorAppointmentsHeader({
  view,
  onViewChange,
  stats,
  isLoading,
}: AdvisorAppointmentsHeaderProps) {
  const kpis: { label: string; meta: string; value: number; icon: typeof CalendarDays; tone: AdminStatTone }[] = [
    { label: 'Total sessions', meta: 'all appointments', value: stats.total, icon: CalendarCheck, tone: 'brand' },
    { label: 'Upcoming', meta: 'scheduled ahead', value: stats.upcoming, icon: Clock3, tone: 'neutral' },
    { label: 'Pending', meta: 'needs response', value: stats.pending, icon: Hourglass, tone: 'warning' },
    { label: 'Completed', meta: 'done', value: stats.completed, icon: CircleCheckBig, tone: 'success' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
            Advising · Schedule
          </p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-ink-primary">My Appointments</h1>
        </div>

        <div
          role="tablist"
          aria-label="Appointment view"
          className="inline-flex h-9 items-center rounded-lg border border-line bg-surface-page p-0.5"
        >
          {(
            [
              { key: 'calendar', label: 'Calendar', icon: CalendarDays },
              { key: 'list', label: 'List', icon: LayoutList },
            ] as const
          ).map((v) => {
            const active = view === v.key;
            const Icon = v.icon;
            return (
              <button
                key={v.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onViewChange(v.key)}
                className={cn(
                  'inline-flex h-full items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition-colors',
                  active
                    ? 'bg-white text-ink-primary shadow-2xs ring-1 ring-line'
                    : 'text-ink-muted hover:text-ink-primary',
                )}
              >
                <Icon className="size-4" aria-hidden />
                {v.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {kpis.map((s) => (
          <AdminStatTile
            key={s.label}
            icon={<s.icon aria-hidden />}
            label={s.label}
            value={String(s.value)}
            meta={s.meta}
            tone={s.tone}
            isLoading={isLoading}
          />
        ))}
      </div>
    </div>
  );
}
