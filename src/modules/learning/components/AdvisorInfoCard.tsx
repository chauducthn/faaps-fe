// The advisor assigned to the student, with the two actions that start an advising session.

import { Link } from 'react-router';
import {
  CalendarDot as CalendarClock,
  EnvelopeSimple as Mail,
  ChatCircleText as MessageSquareText,
  Phone,
  User as UserRound,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import {
  studentCardFillClass,
  studentEyebrowClass,
  studentIconTileNeutralClass,
  studentPrimaryButtonClass,
  studentSecondaryButtonClass,
} from '@/shared/components/learning/studentStyles';
import type { AdvisorInfo } from '@/modules/advising/types/advising';

const STATUS_STYLES: Record<AdvisorInfo['status'], { label: string; tone: StatusPillTone }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  INACTIVE: { label: 'Inactive', tone: 'neutral' },
  ON_LEAVE: { label: 'On leave', tone: 'warning' },
};

export function AdvisorInfoCard({ advisor }: { advisor: AdvisorInfo | null | undefined }) {
  if (!advisor) {
    return (
      <section className={cn(studentCardFillClass, 'p-4')}>
        <h2 className={studentEyebrowClass}>Assigned Advisor</h2>
        <div className="my-auto flex flex-col items-center gap-2 py-6 text-center">
          <span className={cn(studentIconTileNeutralClass, 'size-10')}>
            <UserRound className="size-5" aria-hidden />
          </span>
          <p className="text-sm font-semibold text-ink-primary">No advisor assigned yet</p>
          <p className="text-xs text-ink-muted">
            Your assigned advisor will appear here once configured.
          </p>
        </div>
      </section>
    );
  }

  const status = STATUS_STYLES[advisor.status] ?? STATUS_STYLES.INACTIVE;

  return (
    <section className={cn(studentCardFillClass, 'p-4')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className={studentEyebrowClass}>Assigned Advisor</h2>
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
      </div>

      <div className="mt-3.5 flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand-ink ring-1 ring-inset ring-brand/20"
        >
          {advisor.fullName?.charAt(0).toUpperCase() ?? 'A'}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink-primary">{advisor.fullName}</p>
          <p className="truncate font-mono text-xs text-ink-muted">{advisor.advisorCode}</p>
        </div>
      </div>

      <div className="mt-3.5 space-y-2 border-t border-line-soft pt-3 text-xs text-ink-secondary">
        <p className="flex items-center gap-2 truncate">
          <Mail className="size-4 shrink-0 text-ink-subtle" aria-hidden />
          <span className="truncate">{advisor.email}</span>
        </p>
        <p className="flex items-center gap-2">
          <Phone className="size-4 shrink-0 text-ink-subtle" aria-hidden />
          <span>{advisor.phone ?? 'No phone'}</span>
        </p>
      </div>

      <div className="mt-3.5 flex gap-2 border-t border-line-soft pt-3">
        <Link to="/student/advising-requests" className={cn(studentPrimaryButtonClass, 'flex-1')}>
          <MessageSquareText className="size-4" aria-hidden /> Request
        </Link>
        <Link to="/student/appointments" className={cn(studentSecondaryButtonClass, 'flex-1')}>
          <CalendarClock className="size-4" aria-hidden /> Book
        </Link>
      </div>
    </section>
  );
}
