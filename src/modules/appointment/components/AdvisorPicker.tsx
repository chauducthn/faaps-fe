// src/modules/appointment/components/AdvisorPicker.tsx
// Danh sách cố vấn sinh viên có thể đặt lịch.
//
// BE đã sort ưu tiên cố vấn CÙNG Major Group lên đầu ⇒ component giữ nguyên
// thứ tự BE trả về và gắn badge "Recommended · Same Major Group" cho cố vấn
// có cờ `sameMajorGroup`.
//
// Mỗi cố vấn hiện số slot trống trong ngày đang chọn (nếu BE gộp sẵn `slots`),
// nếu không thì FE tự hỏi `/appointments/available-slots?advisorId=`.
import { useMemo, useState } from 'react';
import { Check, MagnifyingGlass, Sparkle as Sparkles, User as UserRound, X } from '@phosphor-icons/react';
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
  const [query, setQuery] = useState('');
  const [majorFilter, setMajorFilter] = useState('');
  const [cohortFilter, setCohortFilter] = useState('');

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

  const majorOptions = useMemo(() => {
    const set = new Set<string>();
    for (const a of advisorsWithSlots) {
      if (a.majorGroupCode) set.add(a.majorGroupCode);
      for (const m of a.majors ?? []) set.add(m);
    }
    return [...set].sort();
  }, [advisorsWithSlots]);

  const cohortOptions = useMemo(() => {
    const set = new Set<string>();
    for (const a of advisorsWithSlots) {
      for (const c of a.cohorts ?? []) set.add(c);
    }
    return [...set].sort();
  }, [advisorsWithSlots]);

  const trimmedQuery = query.trim().toLowerCase();
  const hasFilter = Boolean(trimmedQuery || majorFilter || cohortFilter);
  const filteredAdvisors = useMemo(() => {
    return advisorsWithSlots.filter((advisor) => {
      const advisorMajors = [...(advisor.majors ?? []), ...(advisor.majorGroupCode ? [advisor.majorGroupCode] : [])];
      const advisorCohorts = advisor.cohorts ?? [];
      if (majorFilter && !advisorMajors.includes(majorFilter)) return false;
      if (cohortFilter && !advisorCohorts.includes(cohortFilter)) return false;
      if (!trimmedQuery) return true;
      const name = (advisor.fullName ?? '').toLowerCase();
      const email = (advisor.email ?? '').toLowerCase();
      const majorMatch = advisorMajors.some((m) => m.toLowerCase().includes(trimmedQuery));
      const cohortMatch = advisorCohorts.some((c) => c.toLowerCase().includes(trimmedQuery));
      return name.includes(trimmedQuery) || email.includes(trimmedQuery) || majorMatch || cohortMatch;
    });
  }, [advisorsWithSlots, trimmedQuery, majorFilter, cohortFilter]);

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
          <span className="text-[11px] font-semibold tabular-nums text-ink-subtle">
            {hasFilter ? `${filteredAdvisors.length} / ${advisorsWithSlots.length}` : advisorsWithSlots.length}
          </span>
        )}
      </div>

      {!isLoading && advisorsWithSlots.length > 0 && (
        <div className="shrink-0 space-y-2 border-b border-line-soft px-2.5 py-2">
          <div className="relative">
            <MagnifyingGlass
              aria-hidden
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, major, cohort..."
              aria-label="Search advisors"
              className="h-8 w-full rounded-md border border-line bg-white pl-8 pr-7 text-xs text-ink-primary placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear advisor search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink-primary"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            )}
          </div>
          {(majorOptions.length > 0 || cohortOptions.length > 0) && (
            <div className="grid grid-cols-2 gap-1.5">
              <select
                aria-label="Filter advisors by major"
                value={majorFilter}
                onChange={(e) => setMajorFilter(e.target.value)}
                className="h-7 rounded-md border border-line bg-white px-2 text-xs text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              >
                <option value="">All majors</option>
                {majorOptions.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <select
                aria-label="Filter advisors by cohort"
                value={cohortFilter}
                onChange={(e) => setCohortFilter(e.target.value)}
                className="h-7 rounded-md border border-line bg-white px-2 text-xs text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              >
                <option value="">All cohorts</option>
                {cohortOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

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
      ) : filteredAdvisors.length === 0 ? (
        <p className="rounded-md bg-surface-page px-4 py-6 text-center text-xs text-ink-muted">
          No advisors match &ldquo;{query.trim()}&rdquo;.
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {filteredAdvisors.map((advisor) => {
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
                    'flex w-full items-start gap-2.5 rounded-md border px-3 py-2.5 text-left transition-colors',
                    active
                      ? 'border-brand bg-brand-soft'
                      : 'border-line bg-white hover:border-brand/40 hover:bg-surface-hover',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                      active ? 'bg-brand text-white' : 'bg-ink-primary text-surface-page',
                    )}
                  >
                    {initialsOf(advisor.fullName)}
                  </span>

                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-tight text-ink-primary">
                        {advisor.fullName ?? '—'}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        {free != null && (
                          <span
                            className={cn(
                              studentTagClass,
                              'whitespace-nowrap tabular-nums',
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
                    </span>

                    {advisor.email && (
                      <span className="block truncate text-xs text-ink-subtle">{advisor.email}</span>
                    )}

                    {((advisor.majors?.length ?? 0) > 0 || (advisor.cohorts?.length ?? 0) > 0) && (
                      <span className="block truncate font-mono text-[11px] text-ink-muted">
                        {[
                          advisor.majors?.length ? advisor.majors.join(', ') : null,
                          advisor.cohorts?.length ? advisor.cohorts.join(', ') : null,
                        ].filter(Boolean).join(' · ')}
                      </span>
                    )}

                    {(sameGroup || advisor.assigned) && (
                      <span className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {advisor.assigned && (
                          <span className={cn(studentTagClass, 'whitespace-nowrap bg-surface-page text-ink-muted ring-1 ring-inset ring-line')}>
                            Assigned advisor
                          </span>
                        )}
                        {sameGroup && (
                          <StatusPill tone="success" icon={<Sparkles className="size-3" aria-hidden />}>
                            Recommended · Same Major Group
                          </StatusPill>
                        )}
                      </span>
                    )}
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
