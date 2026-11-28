// Header and quick-jump buttons (Today, Tomorrow, Next available) for DateSelector.

import { CalendarBlank as CalendarDays, Lightning as Zap } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { studentEyebrowClass } from '@/shared/components/learning/studentStyles';

interface DateSelectorHeaderProps {
  monthLabel: string;
  value: string;
  todayKey: string;
  tomorrowKey: string;
  maxKey: string;
  searching: boolean;
  searchFailed: boolean;
  onJumpTo: (key: string) => void;
  onNextAvailable: () => void;
}

const JUMP_CLASS =
  'inline-flex h-7 items-center rounded-sm border px-2.5 text-[12px] font-medium transition-colors ' +
  'border-line bg-white text-ink-muted hover:border-brand/40 hover:bg-brand-soft/50 hover:text-brand-ink';

export function DateSelectorHeader({
  monthLabel,
  value,
  todayKey,
  tomorrowKey,
  maxKey,
  searching,
  searchFailed,
  onJumpTo,
  onNextAvailable,
}: DateSelectorHeaderProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={cn(studentEyebrowClass, 'flex items-center gap-1.5')}>
          <CalendarDays className="size-3.5" aria-hidden />
          Select a date
        </p>
        <p className="text-[12px] font-semibold tracking-tight text-ink-primary">{monthLabel}</p>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onJumpTo(todayKey)}
          className={cn(
            JUMP_CLASS,
            value === todayKey && 'border-brand bg-brand text-white hover:bg-brand-hover hover:text-white',
          )}
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => onJumpTo(tomorrowKey)}
          disabled={tomorrowKey > maxKey}
          className={cn(
            JUMP_CLASS,
            'disabled:cursor-not-allowed disabled:opacity-40',
            value === tomorrowKey && 'border-brand bg-brand text-white hover:bg-brand-hover hover:text-white',
          )}
        >
          Tomorrow
        </button>
        <button
          type="button"
          onClick={onNextAvailable}
          disabled={searching}
          className={cn(
            'inline-flex h-7 items-center gap-1 rounded-sm border border-dashed border-brand/40 bg-brand-soft/60',
            'px-2.5 text-[12px] font-semibold text-brand-ink transition-colors hover:bg-brand-soft',
            'disabled:cursor-wait disabled:opacity-60',
          )}
        >
          <Zap className="size-3.5" aria-hidden />
          {searching ? 'Finding...' : 'Next available'}
        </button>
        {searchFailed && <span className="text-[11px] font-medium text-ink-subtle">No free days in range</span>}
      </div>
    </>
  );
}
