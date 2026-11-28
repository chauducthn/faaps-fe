// Hero, KPI cards, and quick links for AdvisorPortal.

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
    <>
      <div className="relative overflow-hidden rounded-lg bg-brand px-6 py-7 text-white shadow-2xs sm:px-8 sm:py-8">
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[26px] font-semibold leading-tight tracking-tight">
              {greeting()}, {advisorName}
            </h1>
            <p className="mt-2 max-w-xl text-sm font-medium leading-relaxed text-white/90">
              {pendingCount > 0
                ? `${pendingCount} request${pendingCount === 1 ? '' : 's'} waiting in the queue — claim one to start replying to the student.`
                : 'The queue is empty. No requests are waiting!'}
            </p>
          </div>
          <Link
            to="/advisor/advising-requests"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-white px-5 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft"
          >
            View requests <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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
    </>
  );
}

export function AdvisorQuickLinks() {
  const links = [
    { to: '/advisor/advising-requests', icon: Inbox, title: 'Advising Requests', desc: 'Shared queue — pick one to help' },
    { to: '/advisor/appointments', icon: CalendarDays, title: 'Appointments', desc: 'Calendar & list views' },
    { to: '/advisor/academic-lookup', icon: BookOpen, title: 'Academic Search', desc: 'Curricula & courses' },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {links.map((l) => (
        <Link
          key={l.to}
          to={l.to}
          className="group flex min-h-[80px] items-center gap-3.5 rounded-lg border border-line bg-white p-5 shadow-2xs transition-colors hover:border-brand/40"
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
