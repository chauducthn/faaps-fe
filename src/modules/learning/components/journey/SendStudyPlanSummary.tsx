// Headline figures of the plan being sent, plus a credit-per-term strip to show how the load is spread.

import type { RoadmapSemester } from '../../../ai/types/ai-student';

export interface PlanTotals {
  courses: number;
  credits: number;
  retakes: number;
  electives: number;
}

export function summarizePlan(terms: RoadmapSemester[]): PlanTotals {
  return terms.reduce<PlanTotals>(
    (acc, term) => ({
      courses: acc.courses + term.courses.length,
      credits: acc.credits + term.totalCredits,
      retakes: acc.retakes + term.courses.filter((c) => c.retake).length,
      electives: acc.electives + term.courses.filter((c) => !c.isMandatory && !c.retake).length,
    }),
    { courses: 0, credits: 0, retakes: 0, electives: 0 },
  );
}

export const termLabel = (term: RoadmapSemester) => term.semesterCode ?? `Term ${term.semesterNumber}`;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function SendStudyPlanSummary({ terms, totals }: { terms: RoadmapSemester[]; totals: PlanTotals }) {
  const first = terms[0];
  const last = terms[terms.length - 1];
  const range = terms.length <= 1 ? termLabel(first) : `${termLabel(first)} → ${termLabel(last)}`;
  const avg = terms.length > 0 ? (totals.credits / terms.length).toFixed(1) : '0';
  const peak = Math.max(1, ...terms.map((t) => t.totalCredits));

  return (
    <section aria-label="Plan summary" className="overflow-hidden rounded-lg border border-line bg-white">
      <dl className="grid grid-cols-2 divide-line md:grid-cols-4 md:divide-x [&>div:nth-child(-n+2)]:border-b [&>div]:border-line md:[&>div]:border-b-0">
        <SummaryCell label="Semesters" value={terms.length} hint={range} />
        <SummaryCell label="Courses" value={totals.courses} hint={plural(totals.electives, 'elective')} />
        <SummaryCell label="Credits" value={totals.credits} hint={`Avg ${avg} / term`} />
        <SummaryCell
          label="Retakes"
          value={totals.retakes}
          hint={totals.retakes > 0 ? 'Previously failed' : 'None planned'}
          tone={totals.retakes > 0 ? 'warning' : 'neutral'}
        />
      </dl>
      <div className="border-t border-line-soft bg-surface-page/60 px-4 py-3">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-subtle">Credits per semester</p>
        <ol className="flex items-end gap-2 overflow-x-auto pb-0.5">
          {terms.map((term) => (
            <li key={termLabel(term)} className="flex min-w-[64px] flex-1 flex-col items-center gap-1">
              <span className="text-xs font-semibold tabular-nums text-ink-primary">{term.totalCredits}</span>
              <div className="flex h-10 w-full items-end rounded-sm bg-line-soft">
                <div
                  className="w-full rounded-sm bg-brand/80"
                  style={{ height: `${Math.round((term.totalCredits / peak) * 100)}%` }}
                  aria-hidden
                />
              </div>
              <span className="truncate font-mono text-[11px] text-ink-muted">{termLabel(term)}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function SummaryCell(props: { label: string; value: number; hint: string; tone?: 'neutral' | 'warning' }) {
  const { label, value, hint, tone = 'neutral' } = props;
  return (
    <div className="min-w-0 px-4 py-3">
      <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-subtle">{label}</dt>
      <dd className="mt-1 flex min-w-0 items-baseline gap-2">
        <span className={`text-xl font-semibold tabular-nums tracking-[-0.02em] ${tone === 'warning' ? 'text-amber-700' : 'text-ink-primary'}`}>
          {value}
        </span>
        <span className="truncate text-xs text-ink-muted">{hint}</span>
      </dd>
    </div>
  );
}
