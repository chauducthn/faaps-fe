// Single grouped filter dropdown (Time of day, Mode, Status) matching AdvisorPicker's filter menu.

import { useEffect, useRef, useState } from 'react';
import { CaretDown, CaretLeft, CaretRight, Check, FunnelSimple } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { MENU_PANEL_CLASS } from '@/shared/components/ui/MenuParts';
import type { DayPeriod } from '../../../appointment/components/WeeklyCalendarDay';

type FilterView = 'root' | 'period' | 'mode' | 'status';

const PERIOD_OPTIONS: { value: DayPeriod; label: string }[] = [
  { value: 'ALL', label: 'All day' },
  { value: 'MORNING', label: 'Morning' },
  { value: 'AFTERNOON', label: 'Afternoon' },
  { value: 'EVENING', label: 'Evening' },
];

const MODES = ['CHAT', 'MEET', 'OFFLINE'] as const;
const STATUSES = ['PENDING', 'ACCEPTED', 'AWAITING_REPORT', 'COMPLETED', 'NO_SHOW', 'CANCELLED', 'REJECTED', 'EXPIRED'] as const;

interface AppointmentFilterMenuProps {
  period: DayPeriod;
  mode: string;
  status: string;
  totalCount: number;
  onPeriodChange: (next: DayPeriod) => void;
  onModeChange: (next: string) => void;
  onStatusChange: (next: string) => void;
}

export function AppointmentFilterMenu({
  period,
  mode,
  status,
  totalCount,
  onPeriodChange,
  onModeChange,
  onStatusChange,
}: AppointmentFilterMenuProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<FilterView>('root');
  const rootRef = useRef<HTMLDivElement>(null);

  const close = () => {
    setOpen(false);
    setView('root');
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  const periodLabel = PERIOD_OPTIONS.find((o) => o.value === period)?.label ?? 'All day';
  const activeParts = [period !== 'ALL' ? periodLabel : '', mode, status].filter(Boolean);
  const hasFilter = activeParts.length > 0;
  const triggerLabel = activeParts.length === 0 ? 'All' : activeParts.length === 1 ? activeParts[0] : `${activeParts.length} filters`;

  const rowClass =
    'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-[13px] font-medium ' +
    'text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40';

  const optClass = (selected: boolean) =>
    cn(
      'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] font-medium transition-colors',
      selected ? 'text-ink-primary' : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary',
    );

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => (open ? close() : (setView('root'), setOpen(true)))}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Filter appointments"
        className={cn(
          'inline-flex h-9 max-w-[150px] items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-medium',
          'text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
          (open || hasFilter) && 'border-brand/40 bg-surface-hover text-ink-primary',
        )}
      >
        <FunnelSimple className={cn('size-3.5 shrink-0', hasFilter ? 'text-brand' : 'text-ink-subtle')} aria-hidden />
        <span className="truncate whitespace-nowrap">{triggerLabel}</span>
        <span className="shrink-0 tabular-nums text-ink-subtle">{totalCount}</span>
        <CaretDown className={cn('size-3 shrink-0 text-ink-subtle transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <div role="menu" aria-label="Filter appointments" className={cn(MENU_PANEL_CLASS, 'max-h-72 min-w-[13rem] overflow-y-auto')}>
          {view === 'root' ? (
            <div className="space-y-0.5">
              <button type="button" role="menuitem" onClick={() => setView('period')} className={rowClass}>
                <span>Time</span>
                <span className="inline-flex items-center gap-1 text-xs text-ink-subtle">
                  <span className={cn(period !== 'ALL' && 'font-semibold text-brand-ink')}>{periodLabel}</span>
                  <CaretRight className="size-3.5" aria-hidden />
                </span>
              </button>
              <button type="button" role="menuitem" onClick={() => setView('mode')} className={rowClass}>
                <span>Mode</span>
                <span className="inline-flex items-center gap-1 text-xs text-ink-subtle">
                  <span className={cn(mode && 'font-semibold text-brand-ink')}>{mode || 'All'}</span>
                  <CaretRight className="size-3.5" aria-hidden />
                </span>
              </button>
              <button type="button" role="menuitem" onClick={() => setView('status')} className={rowClass}>
                <span>Status</span>
                <span className="inline-flex items-center gap-1 text-xs text-ink-subtle">
                  <span className={cn(status && 'font-semibold text-brand-ink')}>{status || 'All'}</span>
                  <CaretRight className="size-3.5" aria-hidden />
                </span>
              </button>
              {hasFilter && (
                <div className="mt-1 border-t border-line-soft pt-1">
                  <button
                    type="button"
                    onClick={() => { onPeriodChange('ALL'); onModeChange(''); onStatusChange(''); close(); }}
                    className="w-full rounded-md px-2.5 py-1.5 text-left text-xs font-semibold text-brand-ink hover:bg-surface-hover"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => setView('root')}
                className={
                  'mb-1 flex w-full items-center gap-1.5 border-b border-line-soft px-2 py-1.5 ' +
                  'text-left text-xs font-semibold text-ink-primary hover:bg-surface-hover'
                }
              >
                <CaretLeft className="size-3.5 text-ink-subtle" aria-hidden />
                {view === 'period' ? 'Time' : view === 'mode' ? 'Mode' : 'Status'}
              </button>

              {view === 'period' &&
                PERIOD_OPTIONS.map((opt) => (
                  <button key={opt.value} type="button" role="menuitemradio" aria-checked={period === opt.value}
                    onClick={() => { onPeriodChange(opt.value); close(); }} className={optClass(period === opt.value)}>
                    <Check className={cn('size-3.5 shrink-0 text-brand', period !== opt.value && 'invisible')} aria-hidden />
                    <span>{opt.label}</span>
                  </button>
                ))}

              {view === 'mode' &&
                ['', ...MODES].map((val) => (
                  <button key={val || 'all'} type="button" role="menuitemradio" aria-checked={mode === val}
                    onClick={() => { onModeChange(val); close(); }} className={optClass(mode === val)}>
                    <Check className={cn('size-3.5 shrink-0 text-brand', mode !== val && 'invisible')} aria-hidden />
                    <span>{val || 'All modes'}</span>
                  </button>
                ))}

              {view === 'status' &&
                ['', ...STATUSES].map((val) => (
                  <button key={val || 'all'} type="button" role="menuitemradio" aria-checked={status === val}
                    onClick={() => { onStatusChange(val); close(); }} className={optClass(status === val)}>
                    <Check className={cn('size-3.5 shrink-0 text-brand', status !== val && 'invisible')} aria-hidden />
                    <span>{val || 'All statuses'}</span>
                  </button>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
