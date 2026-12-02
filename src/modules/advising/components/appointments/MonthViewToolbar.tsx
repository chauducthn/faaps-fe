// Month navigation toolbar of the advisor month calendar: prev/next, month + year pickers, date jump, extra actions.

import type { ReactNode } from 'react';
import { CaretDown, CaretLeft as ChevronLeft, CaretRight as ChevronRight } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const NAV_BTN_CLASS =
  'flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-white text-ink-muted ' +
  'transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40';

const FIELD_CLASS =
  'h-8 rounded-md border border-line bg-white px-2.5 text-xs font-semibold text-ink-primary transition-colors ' +
  'hover:bg-surface-hover focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';

/** Native select with the browser arrow replaced by an inset caret, so the arrow never hugs the border. */
function PickerSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
  children: ReactNode;
}) {
  return (
    <span className="relative inline-flex">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={cn(FIELD_CLASS, 'cursor-pointer appearance-none pr-8 tabular-nums')}
      >
        {children}
      </select>
      <CaretDown
        aria-hidden
        weight="bold"
        className="pointer-events-none absolute right-2.5 top-1/2 size-3 -translate-y-1/2 text-ink-subtle"
      />
    </span>
  );
}

export function MonthViewToolbar({
  month,
  selectedDateKey,
  onMonthChange,
  onSelectDate,
  headerEnd,
}: {
  month: Date;
  selectedDateKey: string | null;
  onMonthChange: (next: Date) => void;
  onSelectDate: (key: string | null) => void;
  headerEnd?: ReactNode;
}) {
  const year = month.getFullYear();
  const monthIdx = month.getMonth();
  const baseYear = new Date().getFullYear();
  const years = Array.from({ length: 7 }, (_, i) => Math.min(baseYear, year) - 2 + i);

  const goTo = (nextYear: number, nextMonth: number) => {
    onSelectDate(null);
    onMonthChange(new Date(nextYear, nextMonth, 1));
  };

  const handleDateJump = (raw: string) => {
    if (!raw) return;
    const [y, m, d] = raw.split('-').map(Number);
    if (!y || !m || !d) return;
    onMonthChange(new Date(y, m - 1, 1));
    onSelectDate(raw);
  };

  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1.5">
        <button type="button" aria-label="Previous month" className={NAV_BTN_CLASS} onClick={() => goTo(year, monthIdx - 1)}>
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <PickerSelect label="Select month" value={monthIdx} onChange={(next) => goTo(year, next)}>
          {MONTHS.map((label, idx) => (
            <option key={label} value={idx}>
              {label}
            </option>
          ))}
        </PickerSelect>
        <PickerSelect label="Select year" value={year} onChange={(next) => goTo(next, monthIdx)}>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </PickerSelect>
        <button type="button" aria-label="Next month" className={NAV_BTN_CLASS} onClick={() => goTo(year, monthIdx + 1)}>
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <input
          type="date"
          aria-label="Jump to date"
          value={selectedDateKey ?? ''}
          onChange={(e) => handleDateJump(e.target.value)}
          className={cn(FIELD_CLASS, 'font-medium tabular-nums text-ink-secondary')}
        />
        {headerEnd}
      </div>
    </div>
  );
}
