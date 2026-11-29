// Student / Semester Summary as charts: GPA per term (line) above credits per term (columns).
//
// Two measures on two scales (GPA 0-10, credits), so two charts sharing the term axis, never a dual axis.
// Series colors are validated with the dataviz palette script for both themes:
//   light  cumulative #f26f21 (brand) · semester #2a78d6
//   dark   cumulative #d95926         · semester #3987e5
// Light-mode orange is under 3:1 against the surface, so the lines carry end labels and the Table view
// stays one click away.

import type React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDown, ArrowUp } from '@phosphor-icons/react';
import type { Progress } from '../../academic/services/studentAcademicService';
import { studentEyebrowClass } from '@/shared/components/learning/studentStyles';
import { gradedSemesterGpa } from './semesterGpa';
import { cn } from '@/shared/lib/utils';

type SemesterRow = Progress['semesters'][number];

const STANDING_LABEL: Record<string, string> = {
  GOOD: 'Good standing',
  GOOD_STANDING: 'Good standing',
  DEAN_LIST: 'Dean list',
  WARNING: 'Warning',
  PROBATION: 'Probation',
};

const AXIS_TICK = { fontSize: 11, fill: 'var(--ink-subtle)', fontWeight: 600 };

/** Chart colors per theme, read by the marks as CSS variables. */
export const VIZ_VARS =
  '[--viz-cum:#f26f21] [--viz-sem:#2a78d6] [--viz-surface:#ffffff] ' +
  'dark:[--viz-cum:#d95926] dark:[--viz-sem:#3987e5] dark:[--viz-surface:var(--surface-page)]';

/**
 * GPA axis fitted to the data instead of the full 0-10 scale: a line shows change, so it needs no zero
 * baseline (the credits columns keep theirs). Whole numbers, half a point of air on each side, always inside
 * 0-10, and never narrower than 3 points so a small wobble is not drawn as a cliff.
 */
export function gpaAxis(values: number[]): { domain: [number, number]; ticks: number[] } {
  if (values.length === 0) return { domain: [0, 10], ticks: [0, 2, 4, 6, 8, 10] };
  let lo = Math.max(0, Math.floor(Math.min(...values) - 0.5));
  let hi = Math.min(10, Math.ceil(Math.max(...values) + 0.5));
  while (hi - lo < 3) {
    if (lo > 0) lo -= 1;
    if (hi - lo < 3 && hi < 10) hi += 1;
  }
  const step = hi - lo <= 5 ? 1 : 2;
  if (step === 2 && (hi - lo) % 2 !== 0) {
    if (lo > 0) lo -= 1;
    else hi += 1;
  }
  const ticks: number[] = [];
  for (let t = lo; t <= hi; t += step) ticks.push(t);
  return { domain: [lo, hi], ticks };
}

function SemesterTooltip({ active, payload }: { active?: boolean; payload?: { payload: SemesterRow }[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="min-w-44 rounded-lg border border-line bg-white px-3 py-2 shadow-lg">
      <p className={cn(studentEyebrowClass, 'mb-1.5')}>{row.name || row.code}</p>
      <dl className="space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-ink-secondary">
            <span className="h-0.5 w-3 rounded-full bg-[var(--viz-cum)]" aria-hidden /> Cumulative GPA
          </dt>
          <dd className="font-semibold tabular-nums text-ink-primary">{row.cumulativeGpa?.toFixed(2) ?? '—'}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-ink-secondary">
            <span className="h-0.5 w-3 rounded-full bg-[var(--viz-sem)]" aria-hidden /> Semester GPA
          </dt>
          <dd className="font-semibold tabular-nums text-ink-primary">{row.semesterGpa?.toFixed(2) ?? '—'}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-line-soft pt-1">
          <dt className="text-ink-muted">Credits earned</dt>
          <dd className="tabular-nums text-ink-primary">
            {row.creditsEarned} <span className="text-ink-muted">/ {row.creditsEnrolled}</span>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-ink-muted">Standing</dt>
          <dd className="text-ink-primary">{STANDING_LABEL[row.standing] ?? row.standing}</dd>
        </div>
      </dl>
    </div>
  );
}

function LegendKey({ color, label, bar }: { color: string; label: string; bar?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
      <span
        className={cn(bar ? 'size-2.5 rounded-[3px]' : 'h-0.5 w-3.5 rounded-full')}
        style={{ background: color }}
        aria-hidden
      />
      {label}
    </span>
  );
}

function Insight({ label, value, meta }: { label: string; value: React.ReactNode; meta?: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-md border border-line bg-surface-page px-3 py-2">
      <p className="truncate text-[11px] font-medium text-ink-muted">{label}</p>
      <p className="mt-0.5 truncate text-base font-semibold tracking-tight tabular-nums text-ink-primary">{value}</p>
      {meta && <p className="truncate text-[11px] text-ink-muted">{meta}</p>}
    </div>
  );
}

/** Figures the top KPI row does not already show: the latest term, the best term, pace and lost credits. */
function TermInsights({ data }: { data: (SemesterRow & { label: string })[] }) {
  // Compare graded terms only: a term in progress has no GPA yet.
  const graded = data.filter((s) => s.semesterGpa != null);
  const latest = graded[graded.length - 1];
  const previous = graded.length > 1 ? graded[graded.length - 2] : null;
  const delta =
    latest?.semesterGpa != null && previous?.semesterGpa != null ? latest.semesterGpa - previous.semesterGpa : null;
  const best = data.reduce<(typeof data)[number] | null>(
    (top, s) => (s.semesterGpa != null && (top?.semesterGpa == null || s.semesterGpa > top.semesterGpa) ? s : top),
    null,
  );
  const avgEarned = data.length ? data.reduce((sum, s) => sum + s.creditsEarned, 0) / data.length : 0;
  const lost = data.reduce((sum, s) => sum + Math.max(0, s.creditsEnrolled - s.creditsEarned), 0);
  const lostTerms = data.filter((s) => s.creditsEnrolled > s.creditsEarned).length;

  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      <Insight
        label={`Latest graded term · ${latest?.label ?? '—'}`}
        value={latest?.semesterGpa != null ? latest.semesterGpa.toFixed(2) : '—'}
        meta={
          delta == null ? (
            'No earlier term to compare'
          ) : (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 font-medium',
                delta >= 0 ? 'text-emerald-700' : 'text-red-700',
              )}
            >
              {delta >= 0 ? <ArrowUp className="size-3" weight="bold" aria-hidden /> : <ArrowDown className="size-3" weight="bold" aria-hidden />}
              {delta >= 0 ? '+' : ''}
              {delta.toFixed(2)} vs {previous?.label}
            </span>
          )
        }
      />
      <Insight
        label="Best term"
        value={best?.semesterGpa != null ? best.semesterGpa.toFixed(2) : '—'}
        meta={best ? best.label : undefined}
      />
      <Insight label="Avg credits earned / term" value={avgEarned.toFixed(1)} meta={`${data.length} terms`} />
      <Insight
        label="Credits not earned"
        value={lost}
        meta={lost > 0 ? `In ${lostTerms} ${lostTerms === 1 ? 'term' : 'terms'}` : 'Every enrolled credit earned'}
      />
    </div>
  );
}

export function SemesterSummaryChart({ semesters }: { semesters: SemesterRow[] }) {
  const data = semesters.map((s) => ({ ...s, semesterGpa: gradedSemesterGpa(s), label: s.code || s.name }));
  const last = data[data.length - 1];
  const axis = gpaAxis(
    data.flatMap((s) => [s.semesterGpa, s.cumulativeGpa]).filter((v): v is number => v != null),
  );
  // End labels only when the two lines end far enough apart to read; otherwise legend + tooltip carry it.
  const showEndLabels =
    !!last && last.cumulativeGpa != null && last.semesterGpa != null
      ? Math.abs(last.cumulativeGpa - last.semesterGpa) >= 0.6
      : !!last;

  const endLabel = (key: 'cumulativeGpa' | 'semesterGpa') =>
    function EndLabel(props: { x?: number | string; y?: number | string; index?: number; value?: unknown }) {
      if (!showEndLabels || props.index !== data.length - 1 || props.value == null) return null;
      return (
        <text
          x={Number(props.x) + 8}
          y={Number(props.y)}
          dy={4}
          fontSize={11}
          fontWeight={600}
          fill="var(--ink-secondary)"
          className="tabular-nums"
        >
          {Number(props.value).toFixed(2)}
          <title>{key === 'cumulativeGpa' ? 'Cumulative GPA' : 'Semester GPA'}</title>
        </text>
      );
    };

  return (
    <div className={cn('flex flex-col gap-4 p-4 lg:h-full lg:min-h-0', VIZ_VARS)}>
      <TermInsights data={data} />

      {/* On desktop the charts take the height left in the card, so the card never needs to scroll. */}
      <div className="grid gap-4 lg:min-h-[11rem] lg:flex-1 lg:grid-cols-5 lg:grid-rows-[minmax(0,1fr)]">
      <div className="flex h-56 flex-col lg:col-span-3 lg:h-full">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] font-semibold tracking-tight text-ink-primary">GPA by term</p>
          <div className="flex items-center gap-3">
            <LegendKey color="var(--viz-cum)" label="Cumulative GPA" />
            <LegendKey color="var(--viz-sem)" label="Semester GPA" />
          </div>
        </div>
        <div className="min-h-0 flex-1" role="img" aria-label="Cumulative and semester GPA by term">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 12, right: 44, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--line-soft)" />
              <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: 'var(--line)' }} interval="preserveStartEnd" />
              <YAxis domain={axis.domain} ticks={axis.ticks} tick={AXIS_TICK} tickLine={false} axisLine={false} width={28} />
              <Tooltip cursor={{ stroke: 'var(--line)' }} content={<SemesterTooltip />} />
              <Line
                type="monotone"
                dataKey="semesterGpa"
                name="Semester GPA"
                stroke="var(--viz-sem)"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                connectNulls
                dot={{ r: 4, fill: 'var(--viz-sem)', stroke: 'var(--viz-surface)', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: 'var(--viz-sem)', stroke: 'var(--viz-surface)', strokeWidth: 2 }}
                label={endLabel('semesterGpa')}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="cumulativeGpa"
                name="Cumulative GPA"
                stroke="var(--viz-cum)"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                connectNulls
                dot={{ r: 4, fill: 'var(--viz-cum)', stroke: 'var(--viz-surface)', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: 'var(--viz-cum)', stroke: 'var(--viz-surface)', strokeWidth: 2 }}
                label={endLabel('cumulativeGpa')}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="flex h-56 flex-col border-t border-line-soft pt-3 lg:col-span-2 lg:h-full lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] font-semibold tracking-tight text-ink-primary">Credits by term</p>
          <div className="flex items-center gap-3">
            <LegendKey bar color="var(--viz-cum)" label="Earned" />
            <LegendKey bar color="color-mix(in oklab, var(--viz-cum) 22%, transparent)" label="Enrolled" />
          </div>
        </div>
        <div className="min-h-0 flex-1" role="img" aria-label="Credits earned and enrolled by term">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 12, right: 8, left: 0, bottom: 0 }} barGap={-14}>
              <CartesianGrid vertical={false} stroke="var(--line-soft)" />
              <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: 'var(--line)' }} interval="preserveStartEnd" />
              <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={28} />
              <Tooltip cursor={{ fill: 'var(--surface-hover)' }} content={<SemesterTooltip />} />
              {/* Enrolled is the track (a lighter step of the same hue); earned grows over it from the baseline. */}
              <Bar
                dataKey="creditsEnrolled"
                name="Enrolled"
                barSize={14}
                radius={[4, 4, 0, 0]}
                fill="color-mix(in oklab, var(--viz-cum) 22%, transparent)"
                isAnimationActive={false}
              />
              <Bar
                dataKey="creditsEarned"
                name="Earned"
                barSize={14}
                radius={[4, 4, 0, 0]}
                fill="var(--viz-cum)"
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      </div>
    </div>
  );
}
