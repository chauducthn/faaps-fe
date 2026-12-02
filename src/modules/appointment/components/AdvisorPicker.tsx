// src/modules/appointment/components/AdvisorPicker.tsx
// Danh sách cố vấn sinh viên có thể đặt lịch.
//
// BE đã sort ưu tiên cố vấn CÙNG Major Group lên đầu ⇒ component giữ nguyên
// thứ tự BE trả về và gắn badge "Recommended · Same Major Group" cho cố vấn
// có cờ `sameMajorGroup`.
//
// Mỗi cố vấn hiện số slot trống trong ngày đang chọn (nếu BE gộp sẵn `slots`),
// nếu không thì FE tự hỏi `/appointments/available-slots?advisorId=`.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CaretDown,
  CaretLeft,
  CaretRight,
  Check,
  FunnelSimple,
  MagnifyingGlass,
  Sparkle as Sparkles,
  User as UserRound,
  X,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { isSameMajorGroup, type AdvisorOption } from '../types/advisorOption';
import { type FilterOption } from '@/modules/learning/components/curriculum/FilterDropdown';
import { MENU_PANEL_CLASS } from '@/shared/components/ui/MenuParts';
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
  /** When true, omits the outer pane chrome and header so it composes cleanly inside ModalHeader/ModalFooter. */
  embedded?: boolean;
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
  embedded = false,
}: AdvisorPickerProps) {
  const [query, setQuery] = useState('');
  const [majorFilter, setMajorFilter] = useState('');
  const [cohortFilter, setCohortFilter] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterView, setFilterView] = useState<'root' | 'major' | 'cohort'>('root');
  const filterMenuRef = useRef<HTMLDivElement>(null);

  const closeFilterMenu = () => {
    setFilterOpen(false);
    setFilterView('root');
  };

  useEffect(() => {
    if (!filterOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!filterMenuRef.current?.contains(e.target as Node)) closeFilterMenu();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (filterView !== 'root') {
        setFilterView('root');
      } else {
        closeFilterMenu();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [filterOpen, filterView]);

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

  const majorFilterOptions = useMemo<FilterOption<string>[]>(() => {
    const base = cohortFilter
      ? advisorsWithSlots.filter((a) => (a.cohorts ?? []).includes(cohortFilter))
      : advisorsWithSlots;
    return [
      { key: '', label: 'All majors', count: base.length },
      ...majorOptions.map((m) => {
        const count = base.filter((a) =>
          [...(a.majors ?? []), ...(a.majorGroupCode ? [a.majorGroupCode] : [])].includes(m),
        ).length;
        return { key: m, label: m, count, disabled: count === 0 };
      }),
    ];
  }, [advisorsWithSlots, majorOptions, cohortFilter]);

  const cohortFilterOptions = useMemo<FilterOption<string>[]>(() => {
    const base = majorFilter
      ? advisorsWithSlots.filter((a) =>
          [...(a.majors ?? []), ...(a.majorGroupCode ? [a.majorGroupCode] : [])].includes(majorFilter),
        )
      : advisorsWithSlots;
    return [
      { key: '', label: 'All cohorts', count: base.length },
      ...cohortOptions.map((c) => {
        const count = base.filter((a) => (a.cohorts ?? []).includes(c)).length;
        return { key: c, label: c, count, disabled: count === 0 };
      }),
    ];
  }, [advisorsWithSlots, cohortOptions, majorFilter]);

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
    <div className={cn(embedded ? 'flex min-h-0 flex-1 flex-col' : studentPaneClass, className)}>
      {!embedded && (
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
      )}

      {!isLoading && advisorsWithSlots.length > 0 && (
        <div
          className={cn(
            'flex shrink-0 items-center gap-2 border-b border-line-soft',
            embedded ? 'bg-surface-page/50 px-6 py-3' : 'px-2.5 py-2',
          )}
        >
          <div className="relative min-w-0 flex-1">
            <MagnifyingGlass
              aria-hidden
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search advisor..."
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
            <div ref={filterMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (filterOpen) {
                    closeFilterMenu();
                  } else {
                    setFilterView('root');
                    setFilterOpen(true);
                  }
                }}
                aria-haspopup="menu"
                aria-expanded={filterOpen}
                aria-label="Filter advisors"
                className={cn(
                  'inline-flex h-8 max-w-[120px] items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-ink-secondary transition-colors',
                  'hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                  (filterOpen || majorFilter || cohortFilter) && 'border-brand/40 bg-surface-hover text-ink-primary',
                )}
              >
                <FunnelSimple
                  className={cn('size-3.5 shrink-0', majorFilter || cohortFilter ? 'text-brand' : 'text-ink-subtle')}
                  aria-hidden
                />
                <span className="truncate whitespace-nowrap">
                  {[majorFilter, cohortFilter].filter(Boolean).join(' · ') || 'All'}
                </span>
                <span className="shrink-0 tabular-nums text-ink-subtle">{filteredAdvisors.length}</span>
                <CaretDown
                  className={cn('size-3 shrink-0 text-ink-subtle transition-transform', filterOpen && 'rotate-180')}
                  aria-hidden
                />
              </button>

              {filterOpen && (
                <div
                  role="menu"
                  aria-label="Filter advisors"
                  className={cn(MENU_PANEL_CLASS, 'max-h-72 min-w-[12rem] overflow-y-auto')}
                >
                  {filterView === 'root' ? (
                    <div className="space-y-0.5">
                      {majorOptions.length > 0 && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => setFilterView('major')}
                          className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                        >
                          <span>Major</span>
                          <span className="inline-flex items-center gap-1 text-xs text-ink-subtle">
                            <span className={cn(majorFilter && 'font-semibold text-brand-ink')}>
                              {majorFilter || 'All'}
                            </span>
                            <CaretRight className="size-3.5" aria-hidden />
                          </span>
                        </button>
                      )}
                      {cohortOptions.length > 0 && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => setFilterView('cohort')}
                          className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                        >
                          <span>Cohort</span>
                          <span className="inline-flex items-center gap-1 text-xs text-ink-subtle">
                            <span className={cn(cohortFilter && 'font-semibold text-brand-ink')}>
                              {cohortFilter || 'All'}
                            </span>
                            <CaretRight className="size-3.5" aria-hidden />
                          </span>
                        </button>
                      )}
                      {(majorFilter || cohortFilter) && (
                        <div className="mt-1 border-t border-line-soft pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setMajorFilter('');
                              setCohortFilter('');
                              closeFilterMenu();
                            }}
                            className="w-full rounded-md px-2.5 py-1.5 text-left text-xs font-semibold text-brand-ink transition-colors hover:bg-surface-hover"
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
                        onClick={() => setFilterView('root')}
                        className="mb-1 flex w-full items-center gap-1.5 border-b border-line-soft px-2 py-1.5 text-left text-xs font-semibold text-ink-primary transition-colors hover:bg-surface-hover"
                      >
                        <CaretLeft className="size-3.5 text-ink-subtle" aria-hidden />
                        <span>{filterView === 'major' ? 'Major' : 'Cohort'}</span>
                      </button>
                      {(filterView === 'major' ? majorFilterOptions : cohortFilterOptions).map((o) => {
                        const selected = filterView === 'major' ? o.key === majorFilter : o.key === cohortFilter;
                        return (
                          <button
                            key={`${filterView}-${o.key || 'all'}`}
                            type="button"
                            role="menuitemradio"
                            aria-checked={selected}
                            disabled={o.disabled}
                            onClick={() => {
                              if (filterView === 'major') {
                                setMajorFilter(o.key);
                              } else {
                                setCohortFilter(o.key);
                              }
                              setFilterView('root');
                            }}
                            className={cn(
                              'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] font-medium transition-colors',
                              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                              'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
                              selected ? 'text-ink-primary' : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary',
                            )}
                          >
                            <Check className={cn('size-3.5 shrink-0 text-brand', !selected && 'invisible')} aria-hidden />
                            <span className="flex-1 whitespace-nowrap">{o.label}</span>
                            <span className="tabular-nums text-xs text-ink-subtle">{o.count}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className={cn(studentPaneScrollClass, embedded ? 'px-6 py-4' : 'p-2')}>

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
                    'flex w-full items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition-colors',
                    active
                      ? 'border-brand bg-brand-soft'
                      : 'border-line bg-white hover:border-brand/40 hover:bg-surface-hover',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                      active
                        ? 'bg-brand text-white'
                        : 'bg-surface-page text-ink-secondary ring-1 ring-inset ring-line',
                    )}
                  >
                    {initialsOf(advisor.fullName)}
                  </span>

                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-tight text-ink-primary">
                        {advisor.fullName ?? '—'}
                      </span>
                      {free != null && (
                        <span
                          className={cn(
                            studentTagClass,
                            'shrink-0 whitespace-nowrap tabular-nums',
                            free > 0
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15'
                              : 'bg-surface-page text-ink-muted ring-1 ring-inset ring-line',
                          )}
                        >
                          {free > 0 ? `${free} free` : 'Full'}
                        </span>
                      )}
                    </span>

                    {advisor.email && (
                      <span className="block truncate text-[11.5px] text-ink-subtle">
                        {advisor.email}
                      </span>
                    )}

                    {sameGroup && (
                      <span className="flex flex-wrap items-center gap-2 pt-0.5">
                        <StatusPill tone="success" icon={<Sparkles className="size-3" aria-hidden />}>
                          Recommended · Same Major Group
                        </StatusPill>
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
