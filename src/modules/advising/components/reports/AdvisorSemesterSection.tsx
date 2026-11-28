// Flow 5 — the advisor's advising activity per semester: coverage of flagged students, sessions by format,
// outcomes, and the flagged students still waiting for contact.

import { Link } from 'react-router';
import {
  ArrowRight,
  ChatsCircle,
  CheckCircle,
  EnvelopeSimple,
  ShieldWarning,
  VideoCamera,
} from '@phosphor-icons/react';
import { AdminStatTile } from '@/modules/management/components/AdminStatTile';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import { studentEyebrowClass, studentSelectClass } from '@/shared/components/learning/studentStyles';
import { useOutreachSemesters } from '../../hooks/queries/useOutreach';
import { useAdvisorSemesterReport, useAdvisorSemesterTrend } from '../../hooks/queries/useAdvisorReports';
import { SemesterActivityChart } from './SemesterActivityChart';
import { RISK_REASON } from '../outreach/outreachFormat';
import type { RiskReason } from '../../types/at-risk';

export function AdvisorSemesterSection({
  semesterId,
  onSemesterChange,
}: {
  semesterId: string;
  onSemesterChange: (id: string) => void;
}) {
  const semesters = useOutreachSemesters();
  const report = useAdvisorSemesterReport(semesterId);
  const trend = useAdvisorSemesterTrend();
  const data = report.data;
  const sessions = data?.sessions;
  const outcomeBase = sessions ? sessions.completed + sessions.noShow : 0;

  return (
    <section className="space-y-4" aria-labelledby="semester-report-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className={studentEyebrowClass}>Advising activity</p>
          <h2 id="semester-report-title" className="mt-1 text-lg font-semibold tracking-tight text-ink-primary">
            {data ? `${data.semesterName} (${data.semesterCode})` : 'This semester'}
          </h2>
        </div>
        <select
          aria-label="Report semester"
          value={semesterId}
          onChange={(e) => onSemesterChange(e.target.value)}
          className={`${studentSelectClass()} sm:w-60`}
        >
          <option value="">Current semester</option>
          {(semesters.data ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} — {s.name}
            </option>
          ))}
        </select>
      </div>

      {report.isError ? (
        <InlineAlert tone="error">
          Could not load the semester report.{' '}
          <button type="button" className="font-semibold underline" onClick={() => void report.refetch()}>
            Retry
          </button>
        </InlineAlert>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <AdminStatTile
            icon={<ShieldWarning />}
            label="Flagged students contacted"
            value={data ? `${data.coverageRate}%` : '—'}
            meta={data ? `${data.contactedAtRisk}/${data.atRiskStudents}` : ''}
            tone="brand"
            isLoading={report.isLoading}
            footer={
              data && (
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-line-soft">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.min(100, data.coverageRate)}%` }} />
                </span>
              )
            }
          />
          <AdminStatTile
            icon={<VideoCamera />}
            label="Sessions (online / offline)"
            value={sessions ? `${sessions.online} / ${sessions.offline}` : '—'}
            meta={sessions ? `${sessions.total} total` : ''}
            tone="neutral"
            isLoading={report.isLoading}
          />
          <AdminStatTile
            icon={<EnvelopeSimple />}
            label="Email advising"
            value={sessions ? sessions.email : '—'}
            meta={data ? `${data.requestsResolved}/${data.requestsReceived} requests resolved` : ''}
            tone="neutral"
            isLoading={report.isLoading}
          />
          <AdminStatTile
            icon={<CheckCircle />}
            label="Completed with summary"
            value={data ? data.completedWithSummary : '—'}
            meta={
              sessions && outcomeBase > 0
                ? `${Math.round((sessions.completed / outcomeBase) * 100)}% attended · ${sessions.noShow} no-show`
                : sessions
                  ? `${sessions.upcoming} upcoming`
                  : ''
            }
            tone="success"
            isLoading={report.isLoading}
          />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="rounded-lg border border-line bg-white p-4 shadow-2xs">
          <div className="mb-3 flex items-center gap-2">
            <ChatsCircle className="size-4 text-ink-muted" aria-hidden />
            <h3 className="text-sm font-semibold text-ink-primary">Sessions by semester</h3>
          </div>
          {trend.isLoading ? (
            <div className="h-[260px] animate-pulse rounded-md bg-surface-page" />
          ) : trend.isError ? (
            <InlineAlert tone="error">Could not load the semester trend.</InlineAlert>
          ) : (trend.data ?? []).every((t) => t.sessions.total === 0) ? (
            <p className="flex h-[200px] items-center justify-center text-[13px] text-ink-muted">
              No advising sessions recorded in the last semesters yet.
            </p>
          ) : (
            <SemesterActivityChart data={trend.data ?? []} />
          )}
        </div>

        <div className="flex flex-col rounded-lg border border-line bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h3 className="text-sm font-semibold text-ink-primary">Waiting for contact</h3>
            <Link to="/advisor/outreach" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
              Open list <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          {report.isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-9 animate-pulse rounded-md bg-surface-page" />
              ))}
            </div>
          ) : !data || data.outstanding.length === 0 ? (
            <p className="flex flex-1 items-center justify-center gap-1.5 px-4 py-10 text-[13px] text-ink-muted">
              <CheckCircle className="size-4 text-emerald-600" aria-hidden /> Every flagged student was contacted.
            </p>
          ) : (
            <ul className="divide-y divide-line-soft">
              {data.outstanding.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-ink-primary">{s.fullName ?? s.studentCode}</span>
                    <span className="block truncate text-[11px] text-ink-muted">
                      {s.studentCode} · {s.reasons.map((r) => RISK_REASON[r as RiskReason]?.short ?? r).join(', ')}
                    </span>
                  </span>
                  <StatusPill tone={s.riskLevel === 'HIGH' ? 'danger' : 'warning'}>{s.riskLevel.toLowerCase()}</StatusPill>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
