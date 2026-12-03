// Column definitions and helpers for the Advisor Student Management table.

import { CalendarPlus, EnvelopeSimple, UserCircle } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import type { StaticColumn } from '@/shared/components/common/table/StaticTable';
import type { AcademicStatus, AdviseeStudent } from '../../types/advising';
import type { AtRiskStudent } from '../../types/at-risk';

export type StudentRowAction = 'profile' | 'schedule' | 'email';

export const ACADEMIC_STATUS_TONE: Record<AcademicStatus, StatusPillTone> = {
  ACTIVE: 'success',
  PROBATION: 'warning',
  SUSPENDED: 'danger',
  GRADUATED: 'neutral',
  WITHDRAWN: 'neutral',
  LEAVE_OF_ABSENCE: 'neutral',
};

export function formatAcademicStatus(status: AcademicStatus): string {
  return status
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^\w/, (c) => c.toUpperCase());
}

export function toOutreachTarget(student: AdviseeStudent): AtRiskStudent {
  return {
    id: student.id,
    studentCode: student.studentCode,
    fullName: student.fullName,
    majorCode: student.majorCode,
    majorName: student.majorName,
    currentSemester: student.currentSemester,
    currentGpa: student.currentGpa,
    totalCreditsEarned: student.totalCreditsEarned,
    riskLevel: student.academicStatus === 'SUSPENDED' ? 'HIGH' : 'MEDIUM',
    reasons: [],
    reasonDetails: null,
    detectedAt: null,
    lastContactAt: null,
    lastContactType: null,
    contactCount: 0,
  };
}

const ACTION_BTN_CLASS =
  'inline-flex size-7 items-center justify-center rounded-md border border-line bg-white text-ink-secondary ' +
  'transition-colors hover:border-brand/40 hover:bg-surface-hover hover:text-brand ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30';

export function buildAdvisorStudentColumns(
  onAction: (student: AdviseeStudent, action: StudentRowAction) => void,
): StaticColumn<AdviseeStudent>[] {
  return [
    {
      key: 'studentCode',
      header: 'Student ID',
      sortValue: (s) => s.studentCode,
      headerClassName: '!py-2',
      cellClassName: '!py-2 whitespace-nowrap',
      render: (s) => <span className="font-mono text-xs font-semibold text-ink-secondary">{s.studentCode}</span>,
    },
    {
      key: 'fullName',
      header: 'Student',
      sortValue: (s) => s.fullName ?? s.studentCode,
      headerClassName: '!py-2',
      cellClassName: '!py-2 max-w-[220px]',
      render: (s) => (
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[13px] font-semibold text-ink-primary">{s.fullName ?? s.studentCode}</p>
          <p className="truncate text-[11px] text-ink-subtle">{s.email}</p>
        </div>
      ),
    },
    {
      key: 'major',
      header: 'Major',
      align: 'center',
      sortValue: (s) => s.majorCode,
      headerClassName: '!py-2',
      cellClassName: '!py-2 whitespace-nowrap',
      render: (s) =>
        s.majorCode ? (
          <span
            title={s.majorName || s.majorCode}
            className="rounded-sm bg-line-soft px-2 py-0.5 font-mono text-xs font-medium text-ink-secondary"
          >
            {s.majorCode}
          </span>
        ) : (
          <span className="text-ink-subtle">—</span>
        ),
    },
    {
      key: 'cohort',
      header: 'Cohort',
      align: 'center',
      sortValue: (s) => s.curriculumVersion,
      headerClassName: '!py-2',
      cellClassName: '!py-2 whitespace-nowrap',
      render: (s) => (
        <span className="font-mono text-xs font-medium text-ink-secondary">{s.curriculumVersion || '—'}</span>
      ),
    },
    {
      key: 'semester',
      header: 'Semester',
      align: 'center',
      sortValue: (s) => s.currentSemester,
      headerClassName: '!py-2',
      cellClassName: '!py-2 whitespace-nowrap tabular-nums text-xs text-ink-secondary',
      render: (s) => `Sem ${s.currentSemester}`,
    },
    {
      key: 'gpa',
      header: 'GPA',
      align: 'right',
      sortValue: (s) => s.currentGpa ?? -1,
      headerClassName: '!py-2',
      cellClassName: '!py-2 whitespace-nowrap tabular-nums',
      render: (s) => {
        const low = s.currentGpa != null && s.currentGpa < 5;
        return (
          <span className={cn('text-xs font-semibold', low ? 'text-red-600' : 'text-ink-primary')}>
            {s.currentGpa != null ? s.currentGpa.toFixed(2) : '—'}
          </span>
        );
      },
    },
    {
      key: 'credits',
      header: 'Credits',
      align: 'right',
      sortValue: (s) => s.totalCreditsEarned,
      headerClassName: '!py-2',
      cellClassName: '!py-2 whitespace-nowrap tabular-nums text-xs text-ink-secondary',
      render: (s) => s.totalCreditsEarned,
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      sortValue: (s) => s.academicStatus,
      headerClassName: '!py-2',
      cellClassName: '!py-2 whitespace-nowrap',
      render: (s) => (
        <StatusPill tone={ACADEMIC_STATUS_TONE[s.academicStatus] ?? 'neutral'}>
          {formatAcademicStatus(s.academicStatus)}
        </StatusPill>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      headerClassName: '!py-2',
      cellClassName: '!py-2 whitespace-nowrap',
      render: (s) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            aria-label={`View profile for ${s.fullName ?? s.studentCode}`}
            title="View 360 profile"
            onClick={() => onAction(s, 'profile')}
            className={ACTION_BTN_CLASS}
          >
            <UserCircle className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-label={`Schedule meeting with ${s.fullName ?? s.studentCode}`}
            title="Schedule meeting"
            onClick={() => onAction(s, 'schedule')}
            className={ACTION_BTN_CLASS}
          >
            <CalendarPlus className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-label={`Send email to ${s.fullName ?? s.studentCode}`}
            title="Send email"
            onClick={() => onAction(s, 'email')}
            className={ACTION_BTN_CLASS}
          >
            <EnvelopeSimple className="size-4" aria-hidden />
          </button>
        </div>
      ),
    },
  ];
}
