// Right-column shifts agenda panel for the Advisor Appointments tab.
// Keeps the search box and single grouped filter menu pinned in the header while shifts scroll internally.

import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { WeeklyCalendarDaySection, type DayPeriod } from '../../../appointment/components/WeeklyCalendarDay';
import { AdvisorSearchField } from '../workspace/AdvisorFilters';
import { AppointmentFilterMenu } from './AppointmentFilterMenu';

export interface DayShiftGroup {
  day: Date;
  key: string;
  items: AdvisorAppointment[];
}

interface AdvisorShiftsPanelProps {
  visibleDays: DayShiftGroup[];
  activeFocusKey: string | null;
  search: string;
  period: DayPeriod;
  mode: string;
  status: string;
  expandedDays: Record<string, boolean>;
  isLoading: boolean;
  onSearchChange: (search: string) => void;
  onPeriodChange: (period: DayPeriod) => void;
  onModeChange: (mode: string) => void;
  onStatusChange: (status: string) => void;
  onFocusDay: (key: string | null) => void;
  onToggleExpand: (key: string) => void;
  onSelect: (appointment: AdvisorAppointment) => void;
}

export function AdvisorShiftsPanel({
  visibleDays,
  activeFocusKey,
  search,
  period,
  mode,
  status,
  expandedDays,
  isLoading,
  onSearchChange,
  onPeriodChange,
  onModeChange,
  onStatusChange,
  onFocusDay,
  onToggleExpand,
  onSelect,
}: AdvisorShiftsPanelProps) {
  const totalShown = visibleDays.reduce((sum, entry) => sum + entry.items.length, 0);

  return (
    <section
      className={
        'flex min-h-[20rem] flex-col overflow-hidden rounded-lg border border-line ' +
        'bg-white shadow-2xs xl:min-h-0'
      }
    >
      <header
        className={
          'flex shrink-0 flex-wrap items-center gap-2 border-b border-line-soft ' +
          'bg-surface-page/50 px-4 py-2.5'
        }
      >
        <AdvisorSearchField
          value={search}
          onChange={onSearchChange}
          placeholder="Search student or reason..."
          ariaLabel="Search appointments"
          className="min-w-[160px] flex-1"
        />

        <AppointmentFilterMenu
          period={period}
          mode={mode}
          status={status}
          totalCount={totalShown}
          onPeriodChange={onPeriodChange}
          onModeChange={onModeChange}
          onStatusChange={onStatusChange}
        />

        <button
          type="button"
          disabled={!activeFocusKey}
          onClick={() => onFocusDay(null)}
          className={
            'inline-flex h-9 shrink-0 items-center rounded-md border border-line bg-white px-3 text-xs ' +
            'font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary ' +
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ' +
            'disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-white disabled:hover:text-ink-secondary'
          }
        >
          Show all
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-lg bg-surface-page" />
            ))}
          </div>
        ) : visibleDays.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line bg-surface-page/40 px-4 py-10 text-center">
            <p className="text-sm font-medium text-ink-secondary">
              {activeFocusKey ? 'No shifts scheduled on this day.' : 'No shifts match your filters.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleDays.map(({ day, key, items }) => (
              <WeeklyCalendarDaySection
                key={key}
                day={day}
                items={items}
                focused={activeFocusKey === key}
                expanded={Boolean(expandedDays[key])}
                singleColumn
                onToggleExpand={() => onToggleExpand(key)}
                onFocusDay={() => onFocusDay(key)}
                onSelect={onSelect}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
