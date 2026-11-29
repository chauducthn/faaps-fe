// All terms overview: GPA over the program, along curriculum semesters or calendar terms.
//
// Same two series and colors as the Home "GPA by term" chart (validated for both themes there):
// cumulative = brand orange, per-period GPA = blue.

import { useMemo } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowDown, ArrowUp } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { Progress, TranscriptRow } from '../../../academic/services/studentAcademicService';
import { studentEyebrowClass } from '@/shared/components/learning/studentStyles';
import { gpaAxis, VIZ_VARS } from '../SemesterSummaryChart';
import type { EffectiveCurriculumCourse } from './curriculumBlockRules';
import { gpaBySemester, gpaByTerm, type GpaPoint } from './gpaTrend';

/** Curriculum view: along Sem 1..N. My Journey: along calendar terms. */
export type GpaTrendAxis = 'semester' | 'term';
type Axis = GpaTrendAxis;

const AXIS_TICK = { fontSize: 10, fill: 'var(--ink-subtle)', fontWeight: 600 };

interface Props {
  courses: EffectiveCurriculumCourse[];
  transcriptByCode: Map<string, TranscriptRow>;
  semesters: Progress['semesters'];
  axis: Axis;
  /**
   * The semester / term being viewed (its axis label: "Sem 6", "FA25"). The figures then describe that point
   * and the chart marks it; without it (All terms) they describe the whole range.
   */
  focusLabel?: string;
}

function TrendTooltip({ active, payload, axis }: { active?: boolean; payload?: { payload: GpaPoint }[]; axis: Axis }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="min-w-40 rounded-md border border-line bg-white px-3 py-2 shadow-lg">
      <p className={cn(studentEyebrowClass, 'mb-1.5')}>{p.label}</p>
      <dl className="space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-ink-secondary">
            <span className="h-0.5 w-3 rounded-full bg-[var(--viz-sem)]" aria-hidden /> {axis === 'semester' ? 'Semester' : 'Term'} GPA
          </dt>
          <dd className="font-semibold tabular-nums text-ink-primary">{p.gpa?.toFixed(2) ?? '—'}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-ink-secondary">
            <span className="h-0.5 w-3 rounded-full bg-[var(--viz-cum)]" aria-hidden /> Cumulative
          </dt>
          <dd className="font-semibold tabular-nums text-ink-primary">{p.cumulative?.toFixed(2) ?? '—'}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-line-soft pt-1">
          <dt className="text-ink-muted">{axis === 'semester' ? 'Graded credits' : 'Credits earned'}</dt>
          <dd className="tabular-nums text-ink-primary">{p.credits}</dd>
        </div>
      </dl>
    </div>
  );
}

function LegendKey({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
      <span className="h-0.5 w-3 rounded-full" style={{ background: color }} aria-hidden />
      {label}
    </span>
  );
}

interface Figure {
  label: string;
  value: string;
  delta?: { value: number; vs: string } | null;
  meta?: string;
}

function FigureCell({ figure }: { figure: Figure }) {
  return (
    <div className="min-w-0 px-3">
      <p className="truncate text-[11px] font-medium text-ink-muted">{figure.label}</p>
      <p className="mt-0.5 flex items-baseline gap-1.5 text-base font-semibold tabular-nums text-ink-primary">
        {figure.value}
        {figure.delta && (
          <span
            className={cn('inline-flex items-center text-[11px] font-medium', figure.delta.value >= 0 ? 'text-emerald-700' : 'text-red-700')}
            title={`vs ${figure.delta.vs}`}
          >
            {figure.delta.value >= 0 ? <ArrowUp className="size-3" weight="bold" aria-hidden /> : <ArrowDown className="size-3" weight="bold" aria-hidden />}
            {Math.abs(figure.delta.value).toFixed(2)}
          </span>
        )}
        {figure.meta && <span className="truncate text-[11px] font-normal text-ink-muted">{figure.meta}</span>}
      </p>
    </div>
  );
}

const fmt = (n: number | null | undefined) => (n == null ? '—' : n.toFixed(2));

/** GPA change from the graded point before `index` to the one at `index`. */
function deltaAt(data: GpaPoint[], index: number): Figure['delta'] {
  const current = data[index];
  if (current?.gpa == null) return null;
  for (let i = index - 1; i >= 0; i--) {
    const prev = data[i].gpa;
    if (prev != null) return { value: current.gpa - prev, vs: data[i].label };
  }
  return null;
}

/** The figures above the chart: for one semester / term when focused, else for the whole range. */
function figuresFor(data: GpaPoint[], axis: Axis, focusLabel?: string): Figure[] {
  const unit = axis === 'semester' ? 'Semester' : 'Term';
  const graded = data.filter((p) => p.gpa != null);
  const best = graded.reduce<GpaPoint | null>((top, p) => (top == null || (p.gpa ?? 0) > (top.gpa ?? 0) ? p : top), null);

  if (focusLabel != null) {
    const index = data.findIndex((p) => p.label === focusLabel);
    const point = data[index];
    if (!point || point.gpa == null) {
      // Not graded yet (in progress, Draft, a plan term): compare against where the student stands now.
      const now = [...data].reverse().find((p) => p.cumulative != null);
      return [
        { label: `${unit} GPA`, value: '—', meta: 'Not graded yet' },
        { label: 'Cumulative now', value: fmt(now?.cumulative) },
        { label: `Best · ${best?.label ?? '—'}`, value: fmt(best?.gpa) },
      ];
    }
    return [
      { label: `${unit} GPA`, value: fmt(point.gpa), delta: deltaAt(data, index) },
      { label: `Cumulative after ${point.label}`, value: fmt(point.cumulative) },
      { label: axis === 'semester' ? 'Graded credits' : 'Credits earned', value: String(point.credits) },
    ];
  }

  let latestIndex = -1;
  data.forEach((p, i) => {
    if (p.gpa != null) latestIndex = i;
  });
  const latest = data[latestIndex];
  return [
    { label: 'Cumulative', value: fmt([...data].reverse().find((p) => p.cumulative != null)?.cumulative) },
    { label: `Latest · ${latest?.label ?? '—'}`, value: fmt(latest?.gpa), delta: latestIndex >= 0 ? deltaAt(data, latestIndex) : null },
    { label: `Best · ${best?.label ?? '—'}`, value: fmt(best?.gpa) },
  ];
}

/** A line's dots, drawn larger with a ring at the focused point. */
function focusDot(color: string, focusIndex: number) {
  return function Dot(props: { cx?: number; cy?: number; index?: number; value?: unknown }) {
    const { cx, cy, index } = props;
    if (cx == null || cy == null || props.value == null) return <g key={`dot-${index}`} />;
    const focused = index === focusIndex;
    return (
      <circle
        key={`dot-${index}`}
        cx={cx}
        cy={cy}
        r={focused ? 5.5 : focusIndex >= 0 ? 3 : 3.5}
        fill={color}
        fillOpacity={focusIndex >= 0 && !focused ? 0.55 : 1}
        stroke="var(--viz-surface)"
        strokeWidth={2}
      />
    );
  };
}

export function CurriculumGpaTrend({ courses, transcriptByCode, semesters, axis, focusLabel }: Props) {
  const bySemester = useMemo(() => gpaBySemester(courses, transcriptByCode), [courses, transcriptByCode]);
  const byTerm = useMemo(() => gpaByTerm(semesters), [semesters]);
  const data = axis === 'semester' ? bySemester : byTerm;

  const figures = figuresFor(data, axis, focusLabel);
  const focusIndex = focusLabel == null ? -1 : data.findIndex((p) => p.label === focusLabel);
  const yAxis = gpaAxis(data.flatMap((p) => [p.gpa, p.cumulative]).filter((v): v is number => v != null));

  return (
    <section className={cn('flex min-h-0 flex-1 flex-col', VIZ_VARS)} aria-label="GPA trend">
      <div className="flex items-center justify-between gap-2">
        <p className={studentEyebrowClass}>GPA trend</p>
        <span className="text-[11px] font-medium text-ink-muted">{axis === 'semester' ? 'By semester' : 'By term'}</span>
      </div>

      <div className="mt-2 grid grid-cols-3 divide-x divide-line-soft rounded-md border border-line bg-surface-page py-2">
        {figures.map((f) => (
          <FigureCell key={f.label} figure={f} />
        ))}
      </div>

      {data.length === 0 ? (
        <p className="mt-2 rounded-md border border-dashed border-line px-3 py-6 text-center text-xs text-ink-muted">
          No graded {axis === 'semester' ? 'semesters' : 'terms'} yet.
        </p>
      ) : (
        <>
          <div className="mt-2 flex items-center justify-end gap-3">
            <LegendKey color="var(--viz-sem)" label={axis === 'semester' ? 'Semester GPA' : 'Term GPA'} />
            <LegendKey color="var(--viz-cum)" label="Cumulative" />
          </div>
          <div className="min-h-44 flex-1" role="img" aria-label={`GPA by ${axis}`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--line-soft)" />
                <XAxis
                  dataKey="label"
                  tick={(props: { x?: number | string; y?: number | string; payload?: { value?: unknown } }) => (
                    <text
                      x={Number(props.x)}
                      y={Number(props.y)}
                      dy={12}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={props.payload?.value === focusLabel ? 700 : 600}
                      fill={props.payload?.value === focusLabel ? 'var(--ink-primary)' : 'var(--ink-subtle)'}
                    >
                      {String(props.payload?.value ?? '')}
                    </text>
                  )}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--line)' }}
                  interval="preserveStartEnd"
                  minTickGap={4}
                />
                <YAxis domain={yAxis.domain} ticks={yAxis.ticks} tick={AXIS_TICK} tickLine={false} axisLine={false} width={24} />
                <Tooltip cursor={{ stroke: 'var(--line)' }} content={<TrendTooltip axis={axis} />} />
                {focusIndex >= 0 && <ReferenceLine x={focusLabel} stroke="var(--ink-subtle)" strokeDasharray="3 3" />}
                <Line
                  type="monotone"
                  dataKey="gpa"
                  stroke="var(--viz-sem)"
                  strokeWidth={2}
                  connectNulls
                  dot={focusDot('var(--viz-sem)', focusIndex)}
                  activeDot={{ r: 5, fill: 'var(--viz-sem)', stroke: 'var(--viz-surface)', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="cumulative"
                  stroke="var(--viz-cum)"
                  strokeWidth={2}
                  connectNulls
                  dot={focusDot('var(--viz-cum)', focusIndex)}
                  activeDot={{ r: 5, fill: 'var(--viz-cum)', stroke: 'var(--viz-surface)', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </section>
  );
}
