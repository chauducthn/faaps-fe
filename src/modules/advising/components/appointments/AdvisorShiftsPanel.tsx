// Right-column shifts agenda panel for the Advisor Appointments tab.
// Supports bulk deletion of COMPLETED or REJECTED appointments while keeping header controls pinned.

import { ArrowsDownUp, CheckSquare } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { WeeklyCalendarDaySection, type DayPeriod } from '../../../appointment/components/WeeklyCalendarDay';
import type { AppointmentSortMode } from '../../utils/requestSorting';
import { AdvisorSearchField } from '../workspace/AdvisorFilters';
import {
  AdvisorBulkDeleteBar,
  AdvisorBulkDeleteModal,
  useAdvisorBulkSelection,
} from './AdvisorBulkDeleteBar';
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
  sortMode: AppointmentSortMode;
  expandedDays: Record<string, boolean>;
  isLoading: boolean;
  isDeleting: boolean;
  onSearchChange: (search: string) => void;
  onPeriodChange: (period: DayPeriod) => void;
  onModeChange: (mode: string) => void;
  onStatusChange: (status: string) => void;
  onSortModeChange: (next: AppointmentSortMode) => void;
  onFocusDay: (key: string | null) => void;
  onJumpToday: () => void;
  onToggleExpand: (key: string) => void;
  onSelect: (appointment: AdvisorAppointment) => void;
  onBulkDelete: (ids: string[], onDone: () => void) => void;
}

export function AdvisorShiftsPanel(props: AdvisorShiftsPanelProps) {
  const {
    visibleDays, activeFocusKey, search, period, mode, status, sortMode, expandedDays, isLoading, isDeleting,
    onSearchChange, onPeriodChange, onModeChange, onStatusChange, onSortModeChange,
    onFocusDay, onJumpToday, onToggleExpand, onSelect, onBulkDelete,
  } = props;
  const bulk = useAdvisorBulkSelection(visibleDays);
  const totalShown = visibleDays.reduce((sum, entry) => sum + entry.items.length, 0);

  return (
    <section
      className={
        'flex min-h-[20rem] flex-1 flex-col overflow-hidden rounded-lg border border-line ' +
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
          onClick={() => onSortModeChange(sortMode === 'smart' ? 'time' : 'smart')}
          aria-pressed={sortMode === 'smart'}
          title={sortMode === 'smart' ? 'Smart priority sort (click for time order)' : 'Time order (click for smart priority)'}
          className={cn(
            'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
            sortMode === 'smart'
              ? 'border-brand/40 bg-brand-soft text-brand-ink hover:bg-brand-soft-strong'
              : 'border-line bg-white text-ink-secondary hover:bg-surface-hover hover:text-ink-primary',
          )}
        >
          <ArrowsDownUp className="size-3.5" aria-hidden />
          {sortMode === 'smart' ? 'Smart' : 'Time'}
        </button>

        <button
          type="button"
          onClick={() => (activeFocusKey ? onFocusDay(null) : onJumpToday())}
          className={cn(
            'inline-flex h-9 min-w-[78px] shrink-0 items-center justify-center rounded-md border border-line bg-white px-3',
            'text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
          )}
        >
          {activeFocusKey ? 'Show all' : 'Today'}
        </button>

        <button
          type="button"
          disabled={!bulk.selectionMode && bulk.eligibleIds.length === 0}
          title={
            !bulk.selectionMode && bulk.eligibleIds.length === 0
              ? 'No closed requests to delete'
              : undefined
          }
          onClick={() => (bulk.selectionMode ? bulk.exitSelection() : bulk.setSelectionMode(true))}
          className={
            'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3 text-xs font-medium ' +
            'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ' +
            'disabled:cursor-not-allowed disabled:opacity-45 ' +
            (bulk.selectionMode
              ? 'border-brand/40 bg-brand-soft text-brand-ink hover:bg-brand-soft-strong'
              : 'border-line bg-white text-ink-secondary hover:bg-surface-hover hover:text-ink-primary')
          }
        >
          <CheckSquare className="size-3.5" aria-hidden />
          {bulk.selectionMode ? 'Done' : 'Select'}
        </button>
      </header>

      {bulk.selectionMode ? (
        <AdvisorBulkDeleteBar
          selectedCount={bulk.activeSelectedIds.length}
          eligibleCount={bulk.eligibleIds.length}
          isDeleting={isDeleting}
          onSelectAll={bulk.selectAll}
          onClearSelection={bulk.clearSelection}
          onRequestDelete={() => bulk.setConfirmOpen(true)}
        />
      ) : null}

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
                selectionMode={bulk.selectionMode}
                selectedIds={bulk.selectedIds}
                onToggleSelect={bulk.toggleSelect}
                onToggleExpand={() => onToggleExpand(key)}
                onFocusDay={() => onFocusDay(key)}
                onSelect={onSelect}
              />
            ))}
          </div>
        )}
      </div>

      <AdvisorBulkDeleteModal
        open={bulk.confirmOpen}
        count={bulk.activeSelectedIds.length}
        isDeleting={isDeleting}
        onClose={() => bulk.setConfirmOpen(false)}
        onConfirm={() => onBulkDelete(bulk.activeSelectedIds, bulk.exitSelection)}
      />
    </section>
  );
}
