// Card and loading skeleton for AtRiskStudentsWidget.

import { useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { AtRiskStudent, RiskLevel, RiskReason } from '../types/at-risk';

const LEVEL_STYLES: Record<RiskLevel, { tone: StatusPillTone; bar: string; label: string }> = {
  HIGH: { tone: 'danger', bar: 'bg-red-600', label: 'High' },
  MEDIUM: { tone: 'warning', bar: 'bg-amber-500', label: 'Medium' },
  LOW: { tone: 'success', bar: 'bg-emerald-600', label: 'Low' },
};

const REASON_STYLES: Record<RiskReason, { label: string; tone: StatusPillTone }> = {
  LOW_GPA: { label: 'Low GPA', tone: 'warning' },
  HIGH_ABSENCE: { label: 'High absence', tone: 'neutral' },
  FAILED_COURSES: { label: 'Failed courses', tone: 'danger' },
};

/** Advising status badge: an open appointment outranks an open request. */
const STATUS_STYLES = {
  appointment: { label: 'Appointment scheduled', tone: 'success' },
  advising: { label: 'In advising', tone: 'neutral' },
} as const;

function initialsOf(name: string | null | undefined) {
  return (name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function RiskSkeleton() {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: 3 }).map((_, i) => (
        <li key={i} className="rounded-lg border border-line bg-white p-5">
          <div className="flex items-center gap-3">
            <span className="size-12 shrink-0 animate-pulse rounded-lg bg-surface-page" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-2/3 animate-pulse rounded bg-surface-page" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-surface-page" />
            </div>
          </div>
          <div className="mt-4 h-6 w-24 animate-pulse rounded-sm bg-surface-page" />
        </li>
      ))}
    </ul>
  );
}

export function AtRiskCard({
  student,
  onViewDetail,
}: {
  student: AtRiskStudent;
  onViewDetail: (id: string) => void | Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  const level = LEVEL_STYLES[student.riskLevel] ?? LEVEL_STYLES.LOW;
  const statusBadge = student.hasOpenAppointment
    ? STATUS_STYLES.appointment
    : student.hasOpenRequest
      ? STATUS_STYLES.advising
      : null;

  const handleView = async () => {
    setPending(true);
    try {
      await onViewDetail(student.id);
    } finally {
      setPending(false);
    }
  };

  return (
    <li className="relative overflow-hidden rounded-lg border border-line bg-white p-5 shadow-2xs transition-colors hover:border-brand/40">
      <span aria-hidden className={cn('absolute inset-x-0 top-0 h-1', level.bar)} />

      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-ink-primary text-sm font-semibold text-surface-page"
        >
          {initialsOf(student.fullName)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-ink-primary">{student.fullName ?? '—'}</p>
          <p className="mt-0.5 truncate font-mono text-xs text-ink-secondary">
            {student.studentCode ?? '—'}
            {student.majorName ? ` · ${student.majorName}` : ''}
          </p>
        </div>
        <StatusPill tone={level.tone} icon={<span className={cn('size-1.5 rounded-full', level.bar)} aria-hidden />}>
          {level.label}
        </StatusPill>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {(student.reasons ?? []).map((reason) => {
          const style = REASON_STYLES[reason];
          if (!style) return null;
          return (
            <StatusPill key={reason} tone={style.tone}>
              {style.label}
            </StatusPill>
          );
        })}
        {student.currentGpa != null && (
          <StatusPill tone="neutral">
            GPA {student.currentGpa.toFixed(2)}
          </StatusPill>
        )}
        {statusBadge && <StatusPill tone={statusBadge.tone}>{statusBadge.label}</StatusPill>}
      </div>

      {student.reasonDetails && (
        <p className="mt-3 line-clamp-2 text-sm font-medium leading-relaxed text-ink-muted">
          {student.reasonDetails}
        </p>
      )}

      <button
        type="button"
        onClick={() => void handleView()}
        disabled={pending}
        className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md border border-line bg-white text-sm font-medium text-ink-secondary transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-60"
      >
        {pending ? 'Loading...' : 'View details'}
        {!pending && <ArrowRight className="size-4" aria-hidden />}
      </button>
    </li>
  );
}
