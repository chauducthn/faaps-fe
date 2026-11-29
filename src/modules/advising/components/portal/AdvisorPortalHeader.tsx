// Greeting, KPI tiles, and quick links for AdvisorPortal.
//
// The portal shell already names the current page in its header, so the overview does not
// repeat a large orange hero. It opens with the greeting and a one-line summary, then the
// metric tiles, then the quick links — the same order as the admin overview.

import { Link } from 'react-router';
import {
  ArrowRight,
  BookOpen,
  CalendarBlank as CalendarDays,
  CheckCircle as CircleCheckBig,
  Hourglass,
  Tray as Inbox,
  UsersThree as UsersRound,
} from '@phosphor-icons/react';
import { AdminStatTile, type AdminStatTone } from '../../../management/components/AdminStatTile';

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Good morning';
  if (h < 14) return 'Good noon';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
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
  const stats: {
    label: string;
    value: string;
    sub: string;
    icon: typeof Inbox;
    tone: AdminStatTone;
    loading: boolean;
  }[] = [
    {
      label: 'Assigned Students',
      value: String(totalStudents),
      sub: `${atRiskCount} at risk`,
      icon: UsersRound,
      tone: 'neutral',
      loading: studentsLoading,
    },
    {
      label: 'Pending',
      value: String(pendingTotal ?? '–'),
      sub: 'in the queue',
      icon: Inbox,
      tone: 'brand',
      loading: pendingLoading,
    },
    {
      label: 'In progress',
      value: String(inProgressTotal ?? '–'),
      sub: 'claimed by an advisor',
      icon: Hourglass,
      tone: 'warning',
      loading: inProgressLoading,
    },
    {
      label: 'Resolved',
      value: String(resolvedTotal ?? '–'),
      sub: 'completed',
      icon: CircleCheckBig,
      tone: 'success',
      loading: resolvedLoading,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">Overview</p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-ink-primary">
            {greeting()}, {advisorName}
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ink-muted">
            {pendingCount > 0
              ? `${pendingCount} request${pendingCount === 1 ? '' : 's'} waiting in the queue — claim one to start replying to the student.`
              : 'The queue is empty. No requests are waiting!'}
          </p>
        </div>
        <Link
          to="/advisor/advising-requests"
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-brand px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          View requests <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {stats.map((s) => (
          <AdminStatTile
            key={s.label}
            icon={<s.icon aria-hidden />}
            label={s.label}
            value={s.value}
            meta={s.sub}
            tone={s.tone}
            isLoading={s.loading}
          />
        ))}
      </div>
    </div>
  );
}

export function AdvisorQuickLinks() {
  const links = [
    { to: '/advisor/advising-requests', icon: Inbox, title: 'Advising Requests', desc: 'Shared queue — pick one to help' },
    { to: '/advisor/appointments', icon: CalendarDays, title: 'Appointments', desc: 'Calendar & list views' },
    { to: '/advisor/academic-lookup', icon: BookOpen, title: 'Academic Search', desc: 'Curricula & courses' },
  ];

  return (
    <div className="grid gap-2.5 sm:grid-cols-3">
      {links.map((l) => (
        <Link
          key={l.to}
          to={l.to}
          className="group flex items-center gap-3.5 rounded-lg border border-line bg-white p-4 shadow-2xs transition-colors hover:border-brand/40"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
            <l.icon className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-ink-primary group-hover:text-brand">{l.title}</span>
            <span className="mt-0.5 block truncate text-sm font-medium text-ink-muted">{l.desc}</span>
          </span>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-page text-ink-subtle transition-colors group-hover:bg-brand-soft group-hover:text-brand">
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </Link>
      ))}
    </div>
  );
}
