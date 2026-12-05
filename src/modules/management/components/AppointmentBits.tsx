import {
  Pulse as Activity,
  CalendarBlank as CalendarDays,
  CheckCircle as CheckCircle2,
  Clock,
  UserMinus as UserX,
  XCircle,
  type Icon as LucideIcon,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { AppointmentStatus } from '../types/admin';
import { initialsOf } from './UserInitials';

export {
  durationMinutes,
  formatSlot,
  formatSlotDay,
  formatSlotTime,
  formatSlotTimeRange,
  formatWeekday,
  localDayKey,
} from '../utils/appointmentFormat';

interface StatusMeta {
  label: string;
  icon: LucideIcon;
  badge: string;
  chip: string;
  dot: string;
}

export const STATUS_META: Record<AppointmentStatus, StatusMeta> = {
  EXPIRED: {
    label: 'Expired',
    icon: XCircle,
    badge: 'text-[#475569]',
    chip: 'bg-[#e2e8f0] text-[#334155]',
    dot: 'bg-[#94a3b8]',
  },
  PENDING: {
    label: 'Pending',
    icon: Clock,
    badge: 'text-[#b45309]',
    chip: 'bg-[#fef3c7] text-[#92400e]',
    dot: 'bg-[#f59e0b]',
  },
  ACCEPTED: {
    label: 'Accepted',
    icon: CheckCircle2,
    badge: 'text-[#1d4ed8]',
    chip: 'bg-[#dbeafe] text-[#1e40af]',
    dot: 'bg-[#3b82f6]',
  },
  REJECTED: {
    label: 'Rejected',
    icon: XCircle,
    badge: 'text-[#b91c1c]',
    chip: 'bg-[#fee2e2] text-[#991b1b]',
    dot: 'bg-[#ef4444]',
  },
  AWAITING_REPORT: {
    label: 'Awaiting report',
    icon: Activity,
    badge: 'text-[#6d28d9]',
    chip: 'bg-[#ede9fe] text-[#5b21b6]',
    dot: 'bg-[#8b5cf6]',
  },
  SCHEDULED: {
    label: 'Scheduled',
    icon: Clock,
    badge: 'text-[#1d4ed8]',
    chip: 'bg-[#dbeafe] text-[#1e40af]',
    dot: 'bg-[#3b82f6]',
  },
  IN_PROGRESS: {
    label: 'In progress',
    icon: Activity,
    badge: 'text-[#6d28d9]',
    chip: 'bg-[#ede9fe] text-[#5b21b6]',
    dot: 'bg-[#8b5cf6]',
  },
  COMPLETED: {
    label: 'Completed',
    icon: CheckCircle2,
    badge: 'text-[#047857]',
    chip: 'bg-[#d1fae5] text-[#065f46]',
    dot: 'bg-[#10b981]',
  },
  CANCELLED: {
    label: 'Cancelled',
    icon: XCircle,
    badge: 'text-[#b91c1c]',
    chip: 'bg-[#fee2e2] text-[#991b1b]',
    dot: 'bg-[#ef4444]',
  },
  NO_SHOW: {
    label: 'No-show',
    icon: UserX,
    badge: 'text-[#475569]',
    chip: 'bg-[#e2e8f0] text-[#334155]',
    dot: 'bg-[#94a3b8]',
  },
};


const UNKNOWN_STATUS_META: StatusMeta = {
  label: 'Unknown',
  icon: Clock,
  badge: 'text-[#475569]',
  chip: 'bg-[#e2e8f0] text-[#334155]',
  dot: 'bg-[#94a3b8]',
};

/** Meta for a status; a status the page does not know yet shows as its raw name instead of crashing. */
export function statusMetaOf(status: string | null | undefined): StatusMeta {
  const meta = status ? (STATUS_META as Record<string, StatusMeta>)[status] : undefined;
  return meta ?? { ...UNKNOWN_STATUS_META, label: status ? status.replace(/_/g, ' ').toLowerCase() : 'Unknown' };
}
/** The status order used by the filter dropdown and the KPI cards. */
export const APPOINTMENT_STATUSES = Object.keys(STATUS_META) as AppointmentStatus[];

export function AppointmentStatusBadge({
  status,
  className,
}: {
  status: AppointmentStatus;
  className?: string;
}) {
  const meta = statusMetaOf(status);
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold',
        meta.badge,
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {meta.label}
    </span>
  );
}

const STUDENT_TONES = [
  'bg-brand-soft-strong text-brand-ink',
  'bg-amber-100 text-amber-700',
  'bg-red-100 text-red-700',
  'bg-emerald-100 text-emerald-700',
  'bg-line-soft text-ink-secondary',
  'bg-line-soft text-ink-secondary',
];

function hashName(name: string | null | undefined) {
  const safe = name ?? '';
  let hash = 0;
  for (let index = 0; index < safe.length; index += 1) {
    hash = (hash * 31 + safe.charCodeAt(index)) | 0;
  }
  return Math.abs(hash);
}

export function AppointmentAvatar({
  name,
  kind = 'student',
  className,
}: {
  name: string | null | undefined;
  kind?: 'student' | 'advisor';
  className?: string;
}) {
  const initials = initialsOf(name);
  const tone =
    kind === 'advisor'
      ? 'bg-line-soft text-ink-secondary'
      : STUDENT_TONES[hashName(name) % STUDENT_TONES.length];

  return (
    <span
      aria-hidden
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tracking-wide',
        tone,
        className,
      )}
    >
      {initials}
    </span>
  );
}

/** Icon tile used by the date cell and the schedule header. */
export function CalendarTile({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand ring-1 ring-inset ring-brand/15',
        className,
      )}
    >
      <CalendarDays className="size-[18px]" />
    </span>
  );
}
