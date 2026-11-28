// Toolbar switcher for calendar navigation and list period tabs in AdvisorAppointments.

import {
  CalendarBlank as CalendarDays,
  CaretLeft as ChevronLeft,
  CaretRight as ChevronRight,
  CheckCircle as CircleCheckBig,
  Clock as Clock3,
  ListDashes as LayoutList,
  ArrowsClockwise as RefreshCw,
  SlidersHorizontal,
} from '@phosphor-icons/react';
import { shiftWeek, weekLabel } from '../../../appointment/components/WeeklyCalendar';
import { cn } from '@/shared/lib/utils';
import {
  studentSegmentClass,
  studentSegmentListClass,
  studentTabClass,
  studentTabListClass,
} from '@/shared/components/learning/studentStyles';

export type AppointmentsViewMode = 'calendar' | 'list';
export type AppointmentsListTab = 'upcoming' | 'history';

interface AdvisorAppointmentsToolbarProps {
  view: AppointmentsViewMode;
  onViewChange: (view: AppointmentsViewMode) => void;
  weekAnchor: Date;
  onWeekAnchorChange: (updater: Date | ((prev: Date) => Date)) => void;
  isFetching: boolean;
  onRefresh: () => void;
  showAvailability: boolean;
  onToggleAvailability: () => void;
  tab: AppointmentsListTab;
  onTabChange: (tab: AppointmentsListTab) => void;
  upcomingCount: number;
  historyCount: number;
}

export function AdvisorAppointmentsToolbar({
  view,
  onViewChange,
  weekAnchor,
  onWeekAnchorChange,
  isFetching,
  onRefresh,
  showAvailability,
  onToggleAvailability,
  tab,
  onTabChange,
  upcomingCount,
  historyCount,
}: AdvisorAppointmentsToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className={studentSegmentListClass} role="tablist" aria-label="View mode">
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
              className={cn(studentSegmentClass(active), 'h-8 gap-1.5 px-3 text-[13px]')}
            >
              <Icon className="size-4" aria-hidden />
              {v.label}
            </button>
          );
        })}
      </div>

      {view === 'calendar' ? (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isFetching}
            aria-label="Refresh appointments"
            className="flex size-9 items-center justify-center rounded-md border border-line bg-white text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-60"
          >
            <RefreshCw className={isFetching ? 'size-4 animate-spin' : 'size-4'} />
          </button>
          <button
            type="button"
            onClick={() => onWeekAnchorChange((d) => shiftWeek(d, -1))}
            aria-label="Previous week"
            className="flex size-9 items-center justify-center rounded-md border border-line bg-white text-ink-secondary transition-colors hover:bg-surface-hover"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-[170px] text-center text-sm font-semibold text-ink-primary">
            {weekLabel(weekAnchor)}
          </span>
          <button
            type="button"
            onClick={() => onWeekAnchorChange((d) => shiftWeek(d, 1))}
            aria-label="Next week"
            className="flex size-9 items-center justify-center rounded-md border border-line bg-white text-ink-secondary transition-colors hover:bg-surface-hover"
          >
            <ChevronRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => onWeekAnchorChange(new Date())}
            className="inline-flex h-9 items-center rounded-md border border-line bg-white px-4 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-hover"
          >
            Today
          </button>
          <button
            type="button"
            onClick={onToggleAvailability}
            aria-pressed={showAvailability}
            className={cn(
              'flex h-9 items-center gap-1.5 rounded-md border px-4 text-sm font-medium transition-colors',
              showAvailability
                ? 'border-brand bg-brand-soft text-brand-ink'
                : 'border-line bg-white text-ink-secondary hover:bg-surface-hover',
            )}
          >
            <SlidersHorizontal className="size-4" />
            Availability
          </button>
        </div>
      ) : (
        <div className={studentTabListClass} role="tablist" aria-label="Appointment period">
          {(
            [
              { key: 'upcoming', label: `Upcoming (${upcomingCount})`, icon: Clock3 },
              { key: 'history', label: `History (${historyCount})`, icon: CircleCheckBig },
            ] as const
          ).map((t) => {
            const active = tab === t.key;
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(t.key)}
                className={cn(studentTabClass(active), 'px-4')}
              >
                <Icon className="size-3.5" aria-hidden />
                {t.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
