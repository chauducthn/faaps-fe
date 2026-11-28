// src/modules/advising/components/student360/StudentOverviewTab.tsx
// The "Overview" tab of the Student 360 modal: contact details, the three KPI
// cards (GPA / credits / courses) and the per-semester progress list.
//
// Mọi thuộc tính đều được đọc an toàn (optional chaining + fallback) để API
// trả payload thiếu `progress` / `semesters` không làm tab (và cả app) trắng.

import { CalendarBlank as CalendarDays, EnvelopeSimple as Mail, Phone, User as UserRound } from '@phosphor-icons/react';
import type { AdvisorStudentDetail } from '../../services/advisorService';
import { studentEyebrowClass } from '@/shared/components/learning/studentStyles';
import { ProgressBar } from './shared';

interface Props {
  detail: AdvisorStudentDetail;
}

export default function StudentOverviewTab({ detail }: Props) {
  const profile = detail?.profile ?? null;
  const progress = detail?.progress ?? null;
  const semesters = progress?.semesters ?? [];

  const earnedCredits = progress?.earnedCredits ?? 0;
  const requiredCredits = progress?.requiredCredits ?? 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-lg border border-line bg-white p-4 sm:grid-cols-2">
        <p className="flex items-center gap-2 text-sm text-ink-primary">
          <UserRound className="size-4 text-brand" aria-hidden />
          <span className="text-ink-muted">Student ID:</span>
          <strong className="font-semibold">{profile?.studentCode ?? '—'}</strong>
        </p>
        <p className="flex items-center gap-2 text-sm text-ink-primary">
          <Mail className="size-4 text-brand" aria-hidden />
          <span className="text-ink-muted">Email:</span>
          <strong className="truncate font-semibold">{profile?.email ?? '—'}</strong>
        </p>
        <p className="flex items-center gap-2 text-sm text-ink-primary">
          <Phone className="size-4 text-brand" aria-hidden />
          <span className="text-ink-muted">Phone:</span>
          <strong className="font-semibold">{profile?.phone ?? '—'}</strong>
        </p>
        <p className="flex items-center gap-2 text-sm text-ink-primary">
          <CalendarDays className="size-4 text-brand" aria-hidden />
          <span className="text-ink-muted">Date of birth:</span>
          <strong className="font-semibold">{profile?.dateOfBirth ?? '—'}</strong>
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'GPA', value: progress?.currentGpa?.toFixed(2) ?? '—' },
          {
            label: 'Credits earned',
            value: `${earnedCredits}/${requiredCredits}`,
          },
          {
            label: 'Courses completed',
            value: `${progress?.completedCourses ?? 0}/${progress?.curriculumCourses ?? 0}`,
          },
        ].map((c) => (
          <div key={c.label} className="rounded-lg border border-line bg-white p-4">
            <p className={studentEyebrowClass}>{c.label}</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-ink-primary">{c.value}</p>
            <ProgressBar value={earnedCredits} max={requiredCredits} />
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-line bg-white p-4">
        <h3 className="text-sm font-semibold tracking-tight text-ink-primary">Progress by semester</h3>
        <div className="mt-3 space-y-2">
          {semesters.length === 0 ? (
            <p className="rounded-md border border-dashed border-line bg-surface-page px-3 py-2 text-[13px] text-ink-muted">
              No semester progress is available for this student yet.
            </p>
          ) : (
            semesters.map((s) => (
              <div key={s.code} className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-ink-secondary">
                  {s.name} <span className="text-xs text-ink-subtle">({s.code})</span>
                </span>
                <span className="text-[13px] text-ink-muted">
                  GPA{' '}
                  {typeof s.semesterGpa === 'number' && Number.isFinite(s.semesterGpa)
                    ? s.semesterGpa.toFixed(2)
                    : '—'}{' '}
                  · {s.creditsEarned ?? 0}/{s.creditsEnrolled ?? 0} cr
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
