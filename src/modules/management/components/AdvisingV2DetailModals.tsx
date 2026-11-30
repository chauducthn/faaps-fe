// Drill-down dialogs for Admin Appointment effectiveness (advisor detail & session detail).

import { useQuery } from '@tanstack/react-query';
import { ChalkboardTeacher, ChatCircleText } from '@phosphor-icons/react';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import {
  advisingAnalyticsService,
  type AdvisingSessionRow,
  type AdvisorEffectiveness,
} from '@/modules/advising/services/advisingAnalyticsService';

const fmt = (value: number | null | undefined, digits = 1) => (value == null ? '—' : value.toFixed(digits));

const OUTCOME_TONE: Record<string, StatusPillTone> = {
  IMPROVED: 'success',
  DECLINED: 'danger',
  STABLE: 'neutral',
  INSUFFICIENT_DATA: 'neutral',
};

export function AdvisorEffectivenessModal({
  advisor,
  semesterId,
  onClose,
  onSelectSession,
  onViewAllSessions,
}: {
  advisor: AdvisorEffectiveness | null;
  semesterId: string;
  onClose: () => void;
  onSelectSession: (row: AdvisingSessionRow) => void;
  onViewAllSessions: (advisorId: string) => void;
}) {
  const detail = useQuery({
    queryKey: ['admin', 'advisor-effectiveness-detail', advisor?.advisorId, semesterId],
    queryFn: () => advisingAnalyticsService.advisorDetail(advisor!.advisorId, semesterId || undefined),
    enabled: !!advisor,
  });

  return (
    <Modal open={!!advisor} onClose={onClose} title="Advisor effectiveness detail" className="max-w-[760px]">
      <ModalHeader
        icon={<ChalkboardTeacher aria-hidden />}
        tone="neutral"
        title={advisor?.advisorName ?? 'Advisor detail'}
        description={advisor?.email ?? 'Advising performance, student outcomes and recent sessions.'}
        onClose={onClose}
      />
      <ModalBody className="space-y-4">
        {detail.isLoading && <p className="text-sm text-ink-muted">Loading advisor details…</p>}
        {detail.data && (
          <>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
              {[
                ['Sessions', String(detail.data.activity.totalSessions)],
                ['Completed', String(detail.data.activity.completedSessions)],
                ['Student rating', fmt(detail.data.activity.averageStudentRating)],
                ['Report ≤ 48h', `${fmt(detail.data.activity.onTimeReportRate)}%`],
              ].map(([label, value]) => (
                <div key={label} className="bg-white px-3.5 py-2.5">
                  <p className="text-[11px] font-medium text-ink-muted">{label}</p>
                  <p className="mt-0.5 text-lg font-semibold tabular-nums text-ink-primary">{value}</p>
                </div>
              ))}
            </div>

            <section className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Student outcomes</h4>
              {detail.data.outcomes.length === 0 ? (
                <p className="text-xs text-ink-muted">No student outcomes recorded for this period.</p>
              ) : (
                <ul className="divide-y divide-line-soft rounded-lg border border-line">
                  {detail.data.outcomes.map((row) => (
                    <li key={`${row.studentId}-${row.semesterId}`} className="flex items-center justify-between gap-2 px-3 py-2 text-[13px]">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink-primary">{row.studentName}</p>
                        <p className="text-xs tabular-nums text-ink-muted">
                          GPA {row.semesterGpa ?? '—'} → {row.nextSemesterGpa ?? '—'}
                        </p>
                      </div>
                      <StatusPill tone={OUTCOME_TONE[row.outcomeLabel] ?? 'neutral'}>
                        {row.outcomeLabel.replaceAll('_', ' ')}
                      </StatusPill>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Recent sessions</h4>
                {advisor && (
                  <button
                    type="button"
                    onClick={() => onViewAllSessions(advisor.advisorId)}
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    View all sessions
                  </button>
                )}
              </div>
              {detail.data.sessions.length === 0 ? (
                <p className="text-xs text-ink-muted">No sessions found.</p>
              ) : (
                <ul className="divide-y divide-line-soft rounded-lg border border-line">
                  {detail.data.sessions.slice(0, 8).map((row) => (
                    <li key={row.id}>
                      <button
                        type="button"
                        onClick={() => onSelectSession(row)}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[13px] transition-colors hover:bg-surface-hover"
                      >
                        <span className="truncate font-medium text-ink-primary">{row.studentName}</span>
                        <span className="shrink-0 text-xs tabular-nums text-ink-muted">
                          {new Date(row.scheduledAt).toLocaleString()} · {row.status}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </ModalBody>
      <ModalFooter>
        <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>Close</button>
      </ModalFooter>
    </Modal>
  );
}

export function AdvisingSessionDetailModal({
  session,
  onClose,
}: {
  session: AdvisingSessionRow | null;
  onClose: () => void;
}) {
  const detail = useQuery({
    queryKey: ['admin', 'advising-session-detail', session?.id],
    queryFn: () => advisingAnalyticsService.detail(session!.id),
    enabled: !!session,
  });

  return (
    <Modal open={!!session} onClose={onClose} title="Advising session detail" className="max-w-[760px]">
      <ModalHeader
        icon={<ChatCircleText aria-hidden />}
        tone="neutral"
        title={session ? `${session.studentName} · ${session.advisorName}` : 'Session detail'}
        description={session ? `${session.consultationMode ?? '—'} · ${session.status} · ${new Date(session.scheduledAt).toLocaleString()}` : ''}
        onClose={onClose}
      />
      <ModalBody className="space-y-4 text-[13px]">
        {detail.isLoading && <p className="text-sm text-ink-muted">Loading session…</p>}
        {detail.data && (
          <>
            <section className="space-y-1.5 rounded-lg border border-line bg-surface-page p-3.5">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Consultation report</h4>
              <p className="whitespace-pre-wrap text-ink-primary">{String(detail.data.report.summary || 'No report submitted yet.')}</p>
              {Boolean(detail.data.report.outcome) && (
                <p className="text-ink-secondary"><strong>Outcome:</strong> {String(detail.data.report.outcome)}</p>
              )}
              {Boolean(detail.data.report.internalNote) && (
                <p className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                  <strong>Internal note:</strong> {String(detail.data.report.internalNote)}
                </p>
              )}
            </section>

            <section className="space-y-1.5">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Ratings</h4>
              {detail.data.ratings.length === 0 ? (
                <p className="text-xs text-ink-muted">No ratings submitted.</p>
              ) : (
                <ul className="divide-y divide-line-soft rounded-lg border border-line">
                  {detail.data.ratings.map((rating) => (
                    <li key={String(rating.id)} className="px-3 py-2">
                      <span className="font-semibold text-ink-primary">{String(rating.raterRole)}:</span>{' '}
                      <span className="tabular-nums font-semibold text-brand">{String(rating.overall)}/5</span>
                      {rating.comment ? <span className="text-ink-muted"> · {String(rating.comment)}</span> : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {detail.data.messages.length > 0 && (
              <section className="space-y-1.5">
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Chat transcript</h4>
                <div className="max-h-60 divide-y divide-line-soft overflow-y-auto rounded-lg border border-line">
                  {detail.data.messages.map((message) => (
                    <p key={String(message.id)} className="px-3 py-2">
                      <strong className="text-ink-primary">{String(message.senderName ?? message.senderRole)}:</strong>{' '}
                      <span className="text-ink-secondary">{String(message.content)}</span>
                    </p>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </ModalBody>
      <ModalFooter>
        <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>Close</button>
      </ModalFooter>
    </Modal>
  );
}
