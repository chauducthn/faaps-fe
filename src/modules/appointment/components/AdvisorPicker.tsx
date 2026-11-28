// src/modules/appointment/components/AdvisorPicker.tsx
// Danh sách cố vấn sinh viên có thể đặt lịch.
//
// BE đã sort ưu tiên cố vấn CÙNG Major Group lên đầu ⇒ component giữ nguyên
// thứ tự BE trả về và gắn badge "Recommended · Same Major Group" cho cố vấn
// có cờ `sameMajorGroup`.
//
// Mỗi cố vấn hiện số slot trống trong ngày đang chọn (nếu BE gộp sẵn `slots`),
// nếu không thì FE tự hỏi `/appointments/available-slots?advisorId=`.
import { useMemo } from 'react';
import { Check, Sparkle as Sparkles, User as UserRound } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { isSameMajorGroup, type AdvisorOption } from '../types/advisorOption';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import {
  studentEyebrowClass,
  studentPaneClass,
  studentPaneHeaderClass,
  studentPaneScrollClass,
  studentTagClass,
} from '@/shared/components/learning/studentStyles';

interface AdvisorPickerProps {
  advisors: AdvisorOption[];
  /** Cố vấn đang chọn (users.id). */
  value: string | null;
  onChange: (advisorId: string) => void;
  /** Số slot trống theo từng advisor — key là users.id. */
  slotCounts?: Record<string, number>;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  /** Sizing from the page, e.g. to fill a workspace column. The list scrolls inside. */
  className?: string;
}

function initialsOf(name: string | null | undefined) {
  return (
    (name ?? '')
      .split(' ')
      .filter(Boolean)
      .slice(-2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || '?'
  );
}

export function AdvisorPicker({
  advisors,
  value,
  onChange,
  slotCounts,
  isLoading,
  isError,
  onRetry,
  className,
}: AdvisorPickerProps) {
  /** Cố vấn có slot trống trong ngày đang chọn (được xếp trước). */
  const advisorsWithSlots = useMemo(() => {
    if (!slotCounts) return advisors;
    return [...advisors].sort((a, b) => {
      const aFree = (slotCounts[a.id] ?? 0) > 0 ? 1 : 0;
      const bFree = (slotCounts[b.id] ?? 0) > 0 ? 1 : 0;
      if (aFree !== bFree) return bFree - aFree;
      // Giữ nguyên thứ tự BE (cùng Major Group đã được ưu tiên lên đầu).
      return advisors.indexOf(a) - advisors.indexOf(b);
    });
  }, [advisors, slotCounts]);

  if (isError) {
    return (
      <div className={cn('flex flex-col items-center justify-center gap-2 rounded-lg border border-line bg-white p-8 text-center shadow-2xs', className)}>
        <p className="text-sm text-ink-muted">Could not load the advisors.</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-[13px] font-semibold text-brand-ink transition-colors hover:underline"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={cn(studentPaneClass, className)}>
      <div className={studentPaneHeaderClass}>
        <p className={cn(studentEyebrowClass, 'flex items-center gap-1.5')}>
          <UserRound className="size-3.5" aria-hidden />
          Choose an advisor
        </p>
        {!isLoading && advisorsWithSlots.length > 0 && (
          <span className="text-[11px] font-semibold tabular-nums text-ink-subtle">{advisorsWithSlots.length}</span>
        )}
      </div>
      <div className={cn(studentPaneScrollClass, 'p-2')}>

      {isLoading ? (
        <div className="flex flex-col gap-1.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-[58px] animate-pulse rounded-md bg-line-soft" />
          ))}
        </div>
      ) : advisorsWithSlots.length === 0 ? (
        <p className="rounded-md bg-surface-page px-4 py-6 text-center text-sm text-ink-muted">
          No advisors are available for booking right now.
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {advisorsWithSlots.map((advisor) => {
            const active = value === advisor.id;
            const sameGroup = isSameMajorGroup(advisor);
            const free = slotCounts?.[advisor.id];
            return (
              <li key={advisor.id}>
                <button
                  type="button"
                  onClick={() => onChange(advisor.id)}
                  aria-pressed={active}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors',
                    active
                      ? 'border-brand bg-brand-soft'
                      : 'border-line bg-white hover:border-brand/40 hover:bg-surface-hover',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                      active ? 'bg-brand text-white' : 'bg-ink-primary text-surface-page',
                    )}
                  >
                    {initialsOf(advisor.fullName)}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-semibold tracking-tight text-ink-primary">
                        {advisor.fullName ?? '—'}
                      </span>
                      {sameGroup && (
                        <StatusPill tone="success" icon={<Sparkles className="size-3" aria-hidden />}>
                          Recommended · Same Major Group
                        </StatusPill>
                      )}
                      {advisor.assigned && (
                        <span className={cn(studentTagClass, 'bg-surface-page text-ink-muted ring-1 ring-inset ring-line')}>
                          Assigned advisor
                        </span>
                      )}
                    </span>
                    {advisor.email && (
                      <span className="mt-0.5 block truncate text-xs text-ink-subtle">{advisor.email}</span>
                    )}
                  </span>

                  <span className="flex shrink-0 items-center gap-2">
                    {free != null && (
                      <span
                        className={cn(
                          studentTagClass,
                          free > 0
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15'
                            : 'bg-surface-page text-ink-muted ring-1 ring-inset ring-line',
                        )}
                      >
                        {free > 0 ? `${free} free` : 'Full'}
                      </span>
                    )}
                    {active && <Check className="size-4 shrink-0 text-brand" aria-hidden />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      </div>
    </div>
  );
}
