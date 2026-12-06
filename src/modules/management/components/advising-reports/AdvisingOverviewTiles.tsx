// School-wide advising KPIs: one compact strip so the report tables keep most of the viewport.

import { ChartBar, EnvelopeSimple, ShieldWarning, VideoCamera } from '@phosphor-icons/react';
import { AdminStatTile } from '../AdminStatTile';
import type { SchoolAdvisingOverview } from '../../services/advising-report.service';

/** Share of `part` in `total` as a whole percentage; 0 when there is nothing to divide. */
export const percentOf = (part: number, total: number) => (total <= 0 ? 0 : Math.round((part / total) * 100));

interface Segment {
  value: number;
  className: string;
}

function SegmentBar({ segments, label }: { segments: Segment[]; label: string }) {
  return (
    <div role="img" aria-label={label} className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-line-soft">
      {segments.map((s) => (
        <div key={s.className} className={s.className} style={{ width: `${Math.min(100, Math.max(0, s.value))}%` }} />
      ))}
    </div>
  );
}

export function AdvisingOverviewTiles({ overview, loading }: { overview?: SchoolAdvisingOverview; loading: boolean }) {
  const o = overview;
  const online = o ? percentOf(o.onlineSessions, o.totalSessions) : 0;
  const offline = o ? percentOf(o.offlineSessions, o.totalSessions) : 0;
  const email = o ? percentOf(o.emailSessions, o.totalSessions) : 0;
  const done = o ? percentOf(o.completedSessions, o.totalSessions) : 0;
  const noShow = o ? percentOf(o.noShowSessions, o.totalSessions) : 0;

  return (
    <div className="grid shrink-0 grid-cols-2 gap-2.5 xl:grid-cols-4">
      <AdminStatTile
        icon={<ShieldWarning />}
        tone="brand"
        label="At-risk coverage"
        value={o && o.atRiskStudents > 0 ? `${o.coverageRate}%` : '—'}
        meta={!o ? '' : o.atRiskStudents > 0 ? `${o.contactedAtRisk}/${o.atRiskStudents} contacted` : 'No at-risk students'}
        isLoading={loading}
        footer={o && <SegmentBar label={`${o.coverageRate}% of at-risk students contacted`} segments={[{ value: o.atRiskStudents > 0 ? o.coverageRate : 0, className: 'bg-brand' }]} />}
      />
      <AdminStatTile
        icon={<ChartBar />}
        tone="success"
        label="Session outcomes"
        value={o ? String(o.totalSessions) : '—'}
        meta={o ? `${done}% done · ${noShow}% no-show` : ''}
        isLoading={loading}
        footer={o && (
          <SegmentBar
            label={`${done}% completed, ${noShow}% no-show`}
            segments={[{ value: done, className: 'bg-emerald-500' }, { value: noShow, className: 'bg-red-400' }]}
          />
        )}
      />
      <AdminStatTile
        icon={<VideoCamera />}
        tone="neutral"
        label="Session channels"
        value={o ? `${o.onlineSessions} / ${o.offlineSessions}` : '—'}
        meta={o ? `online ${online}% · offline ${offline}%` : ''}
        isLoading={loading}
        footer={o && (
          <SegmentBar
            label={`Online ${online}%, offline ${offline}%, email ${email}%`}
            segments={[
              { value: online, className: 'bg-brand' },
              { value: offline, className: 'bg-emerald-500' },
              { value: email, className: 'bg-amber-400' },
            ]}
          />
        )}
      />
      <AdminStatTile
        icon={<EnvelopeSimple />}
        tone="warning"
        label="Email advising"
        value={o ? String(o.emailSessions) : '—'}
        meta={o ? `${o.totalStudents} students tracked` : ''}
        isLoading={loading}
        footer={o && <SegmentBar label={`Email ${email}% of sessions`} segments={[{ value: email, className: 'bg-amber-400' }]} />}
      />
    </div>
  );
}
