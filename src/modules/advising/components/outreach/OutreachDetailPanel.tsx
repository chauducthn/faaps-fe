// Right-hand panel of Students to Advise: why the student was flagged and the advising history.

import { CalendarPlus, CheckCircle, EnvelopeSimple, IdentificationCard, UserCircle } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { studentEyebrowClass } from '@/shared/components/learning/studentStyles';
import type { AtRiskStudent } from '../../types/at-risk';
import { useStudentSignals } from '../../hooks/queries/useOutreach';
import { RISK_LEVEL, RISK_REASON, SESSION_TYPE_LABEL, formatDateTime } from './outreachFormat';

export type OutreachAction = 'schedule' | 'email' | 'acknowledge' | 'profile';

const actionClass =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover';

export function OutreachDetailPanel({
  student,
  semesterId,
  semesterCode,
  onAction,
}: {
  student: AtRiskStudent;
  semesterId?: string;
  semesterCode?: string;
  onAction: (action: OutreachAction) => void;
}) {
  const signals = useStudentSignals(student.id, semesterId);
  const data = signals.data;
  const level = RISK_LEVEL[student.riskLevel];

  return (
    <div className="flex min-h-0 flex-col">
      <div className="border-b border-line p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold tracking-tight text-ink-primary">{student.fullName ?? student.studentCode}</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              {student.studentCode}
              {student.majorCode ? ` · ${student.majorCode}` : ''}
              {student.currentSemester ? ` · Semester ${student.currentSemester}` : ''}
              {data?.student.email ? ` · ${data.student.email}` : ''}
            </p>
          </div>
          <StatusPill tone={level.tone}>{level.label}</StatusPill>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {student.reasons.map((reason) => (
            <StatusPill key={reason} tone="neutral">
              {RISK_REASON[reason]?.label ?? reason}
            </StatusPill>
          ))}
        </div>
        {student.reasonDetails && <p className="mt-2 text-[13px] text-ink-secondary">{student.reasonDetails}</p>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => onAction('schedule')} className={cn(actionClass, 'border-brand bg-brand text-white hover:bg-brand-hover')}>
            <CalendarPlus className="size-4" aria-hidden /> Schedule meeting
          </button>
          <button type="button" onClick={() => onAction('email')} className={actionClass}>
            <EnvelopeSimple className="size-4" aria-hidden /> Send email
          </button>
          <button type="button" onClick={() => onAction('profile')} className={actionClass}>
            <IdentificationCard className="size-4" aria-hidden /> Student 360
          </button>
          <button type="button" onClick={() => onAction('acknowledge')} className={actionClass}>
            <CheckCircle className="size-4" aria-hidden /> Acknowledge
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        {signals.isLoading ? (
          <div className="space-y-2" aria-label="Loading details">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse rounded-md bg-surface-page" />
            ))}
          </div>
        ) : signals.isError || !data ? (
          <InlineAlert tone="error">Could not load this student's attendance and grades.</InlineAlert>
        ) : (
          <>
            <section>
              <h3 className={studentEyebrowClass}>Attendance {semesterCode ? `· ${semesterCode}` : '· all terms'}</h3>
              {data.attendance.length === 0 ? (
                <p className="mt-2 text-[13px] text-ink-muted">No attendance imported for this period.</p>
              ) : (
                <ul className="mt-2 divide-y divide-line-soft rounded-md border border-line">
                  {data.attendance.map((row) => {
                    const rate = Math.min(100, Math.max(0, row.absentRate));
                    const tone = row.result === 'FAIL' ? 'bg-red-600' : row.result === 'WARNING' ? 'bg-amber-500' : 'bg-emerald-600';
                    return (
                      <li key={`${row.courseCode}-${row.semesterCode}`} className="px-3 py-2">
                        <div className="flex items-center justify-between gap-2 text-[13px]">
                          <span className="min-w-0 truncate">
                            <span className="font-semibold text-ink-primary">{row.courseCode}</span>
                            <span className="text-ink-muted"> · {row.courseName}</span>
                          </span>
                          <span className="shrink-0 tabular-nums text-ink-secondary">
                            {row.absentSessions}/{row.totalSessions} absent
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-page">
                            <span className={cn('block h-full rounded-full', tone)} style={{ width: `${rate}%` }} />
                          </span>
                          <span className="w-24 shrink-0 text-right text-[11px] font-semibold text-ink-muted">
                            {rate.toFixed(0)}% · {row.result}
                            {!semesterCode && row.semesterCode ? ` · ${row.semesterCode}` : ''}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section>
              <h3 className={studentEyebrowClass}>Low or failed grades</h3>
              {data.lowGrades.length === 0 ? (
                <p className="mt-2 text-[13px] text-ink-muted">No failed or low-score courses for this period.</p>
              ) : (
                <ul className="mt-2 divide-y divide-line-soft rounded-md border border-line">
                  {data.lowGrades.map((row) => (
                    <li key={`${row.courseCode}-${row.semesterCode}-${row.attemptNumber}`} className="flex items-center justify-between gap-2 px-3 py-2 text-[13px]">
                      <span className="min-w-0 truncate">
                        <span className="font-semibold text-ink-primary">{row.courseCode}</span>
                        <span className="text-ink-muted"> · {row.semesterCode ?? '—'}{row.attemptNumber > 1 ? ` · attempt ${row.attemptNumber}` : ''}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="tabular-nums font-semibold text-ink-primary">{row.finalScore?.toFixed(1) ?? '—'}</span>
                        <StatusPill tone={row.status === 'FAILED' ? 'danger' : 'warning'}>{row.status === 'FAILED' ? 'Failed' : 'Low'}</StatusPill>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {data.gpaHistory.length > 0 && (
              <section>
                <h3 className={studentEyebrowClass}>GPA by semester</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {data.gpaHistory.map((row) => (
                    <span key={row.semesterCode} className="rounded-sm border border-line px-2 py-1 text-[11px] text-ink-muted">
                      {row.semesterCode} <span className="font-semibold tabular-nums text-ink-primary">{row.semesterGpa?.toFixed(2) ?? '—'}</span>
                    </span>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h3 className={studentEyebrowClass}>Advising history</h3>
              {data.contacts.length === 0 ? (
                <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-muted">
                  <UserCircle className="size-4" aria-hidden /> No advising contact yet.
                </p>
              ) : (
                <ol className="mt-2 space-y-2">
                  {data.contacts.map((contact) => (
                    <li key={contact.id} className="rounded-md border border-line px-3 py-2">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="font-semibold text-ink-primary">{SESSION_TYPE_LABEL[contact.sessionType] ?? contact.sessionType}</span>
                        <StatusPill tone={contact.status === 'COMPLETED' ? 'success' : contact.status === 'CANCELLED' || contact.status === 'NO_SHOW' ? 'danger' : 'neutral'}>
                          {contact.status.replace('_', ' ').toLowerCase()}
                        </StatusPill>
                      </div>
                      <p className="mt-0.5 text-[11px] text-ink-subtle">
                        {formatDateTime(contact.scheduledAt)}
                        {contact.advisorName ? ` · ${contact.advisorName}` : ''}
                      </p>
                      {(contact.summary || contact.agenda) && (
                        <p className="mt-1 line-clamp-2 text-[12px] text-ink-muted">{contact.summary || contact.agenda}</p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
