import type { StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { AtRiskStudent, RiskLevel, RiskReason } from '../../types/at-risk';

export const RISK_LEVEL: Record<RiskLevel, { label: string; tone: StatusPillTone }> = {
  HIGH: { label: 'High risk', tone: 'danger' },
  MEDIUM: { label: 'Medium risk', tone: 'warning' },
  LOW: { label: 'Low risk', tone: 'neutral' },
};

export const RISK_REASON: Record<RiskReason, { label: string; short: string }> = {
  HIGH_ABSENCE: { label: 'High absence', short: 'Absence' },
  LOW_GPA: { label: 'Low GPA', short: 'Low GPA' },
  FAILED_COURSES: { label: 'Failed courses', short: 'Failed' },
};

export const SESSION_TYPE_LABEL: Record<string, string> = {
  VIRTUAL: 'Online meeting',
  SCHEDULED: 'Offline meeting',
  WALK_IN: 'Walk-in',
  EMAIL: 'Email',
};

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function relativeDays(iso: string | null | undefined): string {
  if (!iso) return 'Never contacted';
  const days = Math.round((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (Number.isNaN(days)) return '—';
  if (days < 0) return `Meeting in ${-days} day${days === -1 ? '' : 's'}`;
  if (days === 0) return 'Contacted today';
  return `Contacted ${days} day${days === 1 ? '' : 's'} ago`;
}

/** A student counts as contacted when the latest contact is less than 30 days old or still ahead. */
export function isRecentlyContacted(student: AtRiskStudent): boolean {
  if (!student.lastContactAt) return false;
  const days = (Date.now() - new Date(student.lastContactAt).getTime()) / 86_400_000;
  return days < 30;
}

/** Default meeting time: the next working day at 09:00, in the value format of a datetime-local input. */
export function nextWorkingMorning(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  while (date.getDay() === 0 || date.getDay() === 6) date.setDate(date.getDate() + 1);
  date.setHours(9, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Agenda text built from the reasons the student was flagged. */
export function defaultAgenda(student: AtRiskStudent): string {
  const topics = student.reasons.map((reason) =>
    reason === 'HIGH_ABSENCE'
      ? 'attendance and what keeps you from class'
      : reason === 'LOW_GPA'
        ? 'study habits and a plan to raise your GPA'
        : 'a retake plan for the courses not passed yet',
  );
  return `Early-warning check-in: ${topics.join('; ')}.${student.reasonDetails ? ` (${student.reasonDetails})` : ''}`;
}
