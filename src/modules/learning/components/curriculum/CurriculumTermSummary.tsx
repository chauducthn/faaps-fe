// Side panel before a course is picked: a summary of the term being viewed (or of every term).
import { ArrowCounterClockwise, CursorClick } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { EffectiveCurriculumCourse } from './curriculumBlockRules';
import { classifyStatus } from './curriculumCourseHelpers';
import { studentEyebrowClass, studentTagClass } from '@/shared/components/learning/studentStyles';

interface Props {
  title: string;
  courses: EffectiveCurriculumCourse[];
  transcriptByCode: Map<string, TranscriptRow>;
  /** Limits apply to a single term; leave them out for the All terms view. */
  maxCredits?: number;
  maxCourses?: number;
  onSelectCourse: (course: EffectiveCurriculumCourse) => void;
}

const RESULT_ROWS = [
  { key: 'PASSED', label: 'Passed', bar: 'bg-emerald-500' },
  { key: 'IN_PROGRESS', label: 'Studying', bar: 'bg-brand' },
  { key: 'FAILED', label: 'Failed', bar: 'bg-red-500' },
  { key: 'NOT_TAKEN', label: 'Remaining', bar: 'bg-ink-subtle' },
] as const;

const WORKLOAD_ROWS = [
  { key: 'LIGHT', label: 'Light', dot: 'bg-emerald-500' },
  { key: 'MEDIUM', label: 'Medium', dot: 'bg-amber-500' },
  { key: 'HEAVY', label: 'Heavy', dot: 'bg-red-500' },
] as const;

function Meter({ label, value, limit }: { label: string; value: number; limit?: number }) {
  const over = limit != null && value > limit;
  const pct = limit ? Math.min(100, Math.round((value / limit) * 100)) : 0;
  return (
    <div className="rounded-md border border-line bg-surface-page px-3 py-2">
      <p className="text-[11px] font-medium text-ink-muted">{label}</p>
      <p className={cn('mt-0.5 text-base font-semibold tabular-nums', over ? 'text-amber-700' : 'text-ink-primary')}>
        {value}
        {limit != null && <span className="text-xs font-normal text-ink-muted"> / {limit}</span>}
      </p>
      {limit != null && (
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-line-soft">
          <div className={cn('h-full rounded-full', over ? 'bg-amber-500' : 'bg-brand')} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

export function CurriculumTermSummary({ title, courses, transcriptByCode, maxCredits, maxCourses, onSelectCourse }: Props) {
  const status = (c: EffectiveCurriculumCourse) => classifyStatus(transcriptByCode.get(c.code.trim().toUpperCase()));
  const credits = courses.reduce((s, c) => s + c.credits, 0);
  const counts = Object.fromEntries(RESULT_ROWS.map((r) => [r.key, courses.filter((c) => status(c) === r.key).length]));
  const workload = Object.fromEntries(WORKLOAD_ROWS.map((w) => [w.key, courses.filter((c) => c.workload?.level === w.key).length]));
  const retakes = courses.filter((c) => status(c) === 'FAILED');
  const total = courses.length || 1;

  return (
    <aside className="flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs lg:h-full" aria-label={`${title} summary`}>
      <div className="shrink-0 border-b border-line-soft px-4 py-3">
        <p className="text-sm font-semibold tracking-tight text-ink-primary">{title}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
          <CursorClick className="size-3.5" aria-hidden /> Select a course to see its details
        </p>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="grid grid-cols-2 gap-2">
          <Meter label="Credits" value={credits} limit={maxCredits} />
          <Meter label="Courses" value={courses.length} limit={maxCourses} />
        </div>

        <section>
          <p className={studentEyebrowClass}>Results</p>
          <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-line-soft" aria-hidden>
            {RESULT_ROWS.map((r) => (
              <div key={r.key} className={r.bar} style={{ width: `${(counts[r.key] / total) * 100}%` }} />
            ))}
          </div>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            {RESULT_ROWS.map((r) => (
              <div key={r.key} className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-ink-muted">
                  <span className={cn('size-2 rounded-[3px]', r.bar)} aria-hidden /> {r.label}
                </dt>
                <dd className="font-semibold tabular-nums text-ink-primary">{counts[r.key]}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <p className={studentEyebrowClass}>Workload mix</p>
          <dl className="mt-2 grid grid-cols-3 gap-2 text-xs">
            {WORKLOAD_ROWS.map((w) => (
              <div key={w.key} className="rounded-md border border-line px-2.5 py-1.5">
                <dt className="flex items-center gap-1.5 text-ink-muted">
                  <span className={cn('size-1.5 rounded-full', w.dot)} aria-hidden /> {w.label}
                </dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-ink-primary">{workload[w.key]}</dd>
              </div>
            ))}
          </dl>
          {workload.HEAVY >= 3 && (
            <p className="mt-1.5 text-[11px] text-amber-700">Three or more heavy courses: consider moving one to a lighter term.</p>
          )}
        </section>

        {retakes.length > 0 && (
          <section>
            <p className={cn(studentEyebrowClass, 'flex items-center gap-1.5')}>
              <ArrowCounterClockwise className="size-3.5" aria-hidden /> To retake
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {retakes.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  title={c.name}
                  onClick={() => onSelectCourse(c)}
                  className={cn(studentTagClass, 'bg-red-50 font-mono text-red-700 ring-1 ring-inset ring-red-600/20 hover:bg-red-100')}
                >
                  {c.code}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
