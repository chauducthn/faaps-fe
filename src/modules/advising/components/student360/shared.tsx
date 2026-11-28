// src/modules/advising/components/student360/shared.tsx
// Pieces shared by the Student 360 tabs: the progress bar and the initials badge.

import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import { studentProgressFillClass, studentProgressTrackClass } from '@/shared/components/learning/studentStyles';

/** A slim progress bar (credits earned / credits required). */
export function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className={cn(studentProgressTrackClass, 'mt-2 h-2')}>
      <div className={cn(studentProgressFillClass, 'transition-all')} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Up to two uppercase initials of a person's name. */
export function initialsOf(name: string | null | undefined) {
  return (name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

const ACADEMIC_STATUS_TONES: Record<string, StatusPillTone> = {
  ACTIVE: 'success',
  PROBATION: 'warning',
  SUSPENDED: 'danger',
  GRADUATED: 'neutral',
  WITHDRAWN: 'neutral',
  LEAVE_OF_ABSENCE: 'neutral',
};

/** The academic-status pill used in the modal header. */
export function AcademicStatusPill({ status }: { status: string | null }) {
  return (
    <StatusPill tone={ACADEMIC_STATUS_TONES[status ?? ''] ?? 'neutral'} className="px-3 py-1">
      {status ?? '—'}
    </StatusPill>
  );
}
