// Greeting, hairline summary bar, and quick links for AdvisorPortal.

import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  BookOpen,
  CheckCircle as CircleCheckBig,
  Hourglass,
  Tray as Inbox,
  UsersThree as UsersRound,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { AdminStatTone } from '../../../management/components/AdminStatTile';

const CELL_CLASS =
  'group flex min-w-0 flex-col gap-1 bg-white px-4 py-3 transition-colors hover:bg-surface-hover ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40';

const ICON_TONE: Record<AdminStatTone, string> = {
  neutral: 'text-ink-subtle',
  brand: 'text-brand',
  success: 'text-emerald-600',
  warning: 'text-amber-600',
  danger: 'text-red-600',
};

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Good morning';
  if (h < 14) return 'Good noon';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

interface SummaryCellProps {
  icon: ReactNode;
  label: string;
  value: string;
  meta: string;
  isLoading: boolean;
  tone: AdminStatTone;
  to: string;
}

function SummaryCell({ icon, label, value, meta, isLoading, tone, to }: SummaryCellProps) {
  return (
    <Link to={to} className={CELL_CLASS}>
      <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-ink-muted">
        <span className={cn('shrink-0 [&_svg]:size-4', ICON_TONE[tone])}>{icon}</span>
        <span className="truncate">{label}</span>
      </span>
      {isLoading ? (
        <span className="my-1 block h-5 w-14 animate-pulse rounded-sm bg-line-soft" />
      ) : (
        <span className="text-xl font-semibold leading-tight tracking-tight text-ink-primary tabular-nums">
          {value}
        </span>
      )}
      <span className="truncate text-[11px] text-ink-subtle">{meta}</span>
    </Link>
  );
}

interface AdvisorPortalHeaderProps {
  advisorName: string;
  totalStudents: number;
  atRiskCount: number;
  pendingCount: number;
  studentsLoading: boolean;
  pendingLoading: boolean;
  inProgressLoading: boolean;
  resolvedLoading: boolean;
  pendingTotal?: number;
  inProgressTotal?: number;
  resolvedTotal?: number;
}

export function AdvisorPortalHeader({
  advisorName,
  totalStudents,
  atRiskCount,
  pendingCount,
  studentsLoading,
  pendingLoading,
  inProgressLoading,
  resolvedLoading,
  pendingTotal,
  inProgressTotal,
  resolvedTotal,
}: AdvisorPortalHeaderProps) {
  const summaryNote = pendingCount > 0
    ? `${pendingCount} pending in queue`
    : 'Queue is clear';

  return (
    <section aria-label="Advisor overview summary" className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h1 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
            {greeting()}, {advisorName}
          </h1>
          <span className="truncate text-xs text-ink-muted">{summaryNote}</span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/advisor/academic-lookup"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover"
          >
            <BookOpen className="size-4 text-ink-muted" aria-hidden />
            Academic search
          </Link>
          <Link
            to="/advisor/advising-requests"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-brand px-3 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            View requests <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line xl:grid-cols-4">
        <SummaryCell
          icon={<UsersRound aria-hidden />}
          label="Assigned Students"
          value={String(totalStudents)}
          meta={`${atRiskCount} at risk`}
          isLoading={studentsLoading}
          tone={atRiskCount > 0 ? 'warning' : 'neutral'}
          to="/advisor/outreach"
        />
        <SummaryCell
          icon={<Inbox aria-hidden />}
          label="Pending"
          value={String(pendingTotal ?? '–')}
          meta="in the queue"
          isLoading={pendingLoading}
          tone="brand"
          to="/advisor/advising-requests"
        />
        <SummaryCell
          icon={<Hourglass aria-hidden />}
          label="In progress"
          value={String(inProgressTotal ?? '–')}
          meta="claimed by an advisor"
          isLoading={inProgressLoading}
          tone="warning"
          to="/advisor/advising-requests?tab=tickets"
        />
        <SummaryCell
          icon={<CircleCheckBig aria-hidden />}
          label="Resolved"
          value={String(resolvedTotal ?? '–')}
          meta="completed"
          isLoading={resolvedLoading}
          tone="success"
          to="/advisor/advising-requests?tab=tickets"
        />
      </div>
    </section>
  );
}

export function AdvisorQuickLinks() {
  const links = [
    { to: '/advisor/advising-requests', icon: Inbox, title: 'Advising Requests', desc: 'Shared queue — pick one to help' },
    { to: '/advisor/academic-lookup', icon: BookOpen, title: 'Academic Search', desc: 'Curricula & courses' },
  ];

  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {links.map((l) => (
        <Link
          key={l.to}
          to={l.to}
          className="group flex items-center gap-3.5 rounded-lg border border-line bg-white p-4 shadow-2xs transition-colors hover:border-brand/40"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
            <l.icon className="size-[18px]" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-ink-primary group-hover:text-brand">{l.title}</span>
            <span className="mt-0.5 block truncate text-xs text-ink-muted">{l.desc}</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-ink-subtle group-hover:text-brand" aria-hidden />
        </Link>
      ))}
    </div>
  );
}
