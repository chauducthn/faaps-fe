// Hero banner, KPI cards, and status filter bar for AdvisorStudyPlans.

import { Link } from 'react-router';
import { ArrowRight, BookOpenText as BookOpenCheck, CheckCircle as CircleCheckBig, NotePencil as FileEdit, Tray as Inbox, MagnifyingGlass as Search } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { AdminStatTile, type AdminStatTone } from '../../../management/components/AdminStatTile';

export type StudyPlanStatusFilter = 'SUBMITTED' | 'APPROVED' | 'NEEDS_REVISION';

const TABS: { key: StudyPlanStatusFilter; label: string; icon: typeof Inbox }[] = [
  { key: 'SUBMITTED', label: 'Submitted', icon: Inbox },
  { key: 'APPROVED', label: 'Approved', icon: CircleCheckBig },
  { key: 'NEEDS_REVISION', label: 'Needs revision', icon: FileEdit },
];

interface StudyPlansCounts {
  total: number;
  submitted: number;
  approved: number;
  needsRevision: number;
}

export function StudyPlansHeader({
  counts,
  countsLoading,
  countsFailed,
}: {
  counts: StudyPlansCounts | null;
  countsLoading: boolean;
  countsFailed: boolean;
}) {
  const countValue = (value: number | undefined) =>
    countsLoading ? null : countsFailed ? '–' : String(value ?? 0);

  const kpis: { label: string; value: string | null; sub: string; icon: typeof Inbox; tone: AdminStatTone }[] = [
    { label: 'Total plans', value: countValue(counts?.total), sub: 'all semesters', icon: BookOpenCheck, tone: 'neutral' },
    { label: 'Submitted', value: countValue(counts?.submitted), sub: 'needs review', icon: Inbox, tone: 'brand' },
    { label: 'Approved', value: countValue(counts?.approved), sub: 'ready to go', icon: CircleCheckBig, tone: 'success' },
    { label: 'Needs revision', value: countValue(counts?.needsRevision), sub: 'waiting on student', icon: FileEdit, tone: 'warning' },
  ];

  return (
    <>
      <div className="relative overflow-hidden rounded-lg bg-brand px-6 py-7 text-white shadow-2xs sm:px-8 sm:py-8">
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-[26px] font-semibold leading-tight tracking-tight">
              <BookOpenCheck className="size-7" aria-hidden />
              Study Plan Reviews
            </h1>
            <p className="mt-2 max-w-xl text-sm font-medium leading-relaxed text-white/90">
              {countsLoading
                ? 'Loading the plans that need your review…'
                : countsFailed
                  ? 'Could not load the review counts right now.'
                  : (counts?.submitted ?? 0) > 0
                    ? `${counts?.submitted} plan${counts?.submitted === 1 ? '' : 's'} waiting for your review.`
                    : 'No plans waiting for review right now. Nice work!'}
            </p>
          </div>
          <Link
            to="/advisor"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-white px-5 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft"
          >
            Back to Overview <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((s) => (
          <AdminStatTile
            key={s.label}
            icon={<s.icon aria-hidden />}
            label={s.label}
            value={s.value ?? ''}
            meta={s.sub}
            tone={s.tone}
            isLoading={s.value === null}
          />
        ))}
      </div>
    </>
  );
}

export function StudyPlanFilterBar({
  status,
  search,
  onStatusChange,
  onSearchChange,
}: {
  status: StudyPlanStatusFilter;
  search: string;
  onStatusChange: (status: StudyPlanStatusFilter) => void;
  onSearchChange: (search: string) => void;
}) {
  return (
    <>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-ink-primary">Plans awaiting you</h2>
          <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink-muted">
            Filter by status, then open a plan to approve, reject, or request changes.
          </p>
        </div>
        <label className="flex h-10 w-full items-center gap-2 rounded-md border border-line bg-white px-3.5 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15 lg:w-72">
          <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search student, code, semester..."
            aria-label="Search study plans"
            className="flex-1 bg-transparent text-sm font-medium text-ink-primary outline-none placeholder:font-normal placeholder:text-ink-subtle"
          />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter plans by status">
        {TABS.map((t) => {
          const activeTab = status === t.key;
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={activeTab}
              onClick={() => onStatusChange(t.key)}
              className={cn(
                'inline-flex h-9 items-center gap-1.5 rounded-md px-4 text-sm font-medium transition-colors',
                activeTab
                  ? 'bg-brand text-white shadow-2xs'
                  : 'bg-white text-ink-secondary ring-1 ring-inset ring-line hover:bg-surface-hover hover:text-ink-primary',
              )}
            >
              <Icon className="size-3.5" aria-hidden />
              {t.label}
            </button>
          );
        })}
      </div>
    </>
  );
}
