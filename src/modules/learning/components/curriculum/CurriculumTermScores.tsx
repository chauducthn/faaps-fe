// One term's overview: the score of every course in it, against the term GPA.
//
// Columns on a fixed 0-10 scale so terms compare at a glance, and the plot takes whatever height the panel has
// left, so a term of one course fills it as well as a term of seven. Passed = solid brand orange (the single
// accent), failed = red outline with a light red fill so it differs by shape as well as hue, term GPA = a
// neutral dashed line that reads on top of either. Columns open the course.

import { useMemo } from 'react';
import { cn } from '@/shared/lib/utils';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import { studentEyebrowClass } from '@/shared/components/learning/studentStyles';
import type { EffectiveCurriculumCourse } from './curriculumBlockRules';
import { termCourseScores, termGpa, type CourseScore } from './gpaTrend';

interface Props {
  courses: EffectiveCurriculumCourse[];
  transcriptByCode: Map<string, TranscriptRow>;
  attemptsByCode: Map<string, { attempts: TranscriptRow[] }>;
  /** My Journey calendar term (FA2025): show the attempt taken in it. */
  termCode?: string;
  onSelectCourse: (course: EffectiveCurriculumCourse) => void;
}

const UNGRADED_LABEL: Record<string, string> = {
  IN_PROGRESS: 'Studying',
  NOT_TAKEN: 'Not taken',
};

const pct = (score: number) => `${Math.max(0, Math.min(10, score)) * 10}%`;

function Figure({ label, value, meta }: { label: string; value: string; meta?: string }) {
  return (
    <div className="min-w-0 px-3">
      <p className="truncate text-[11px] font-medium text-ink-muted">{label}</p>
      <p className="mt-0.5 flex items-baseline gap-1.5 text-base font-semibold tabular-nums text-ink-primary">
        {value}
        {meta && <span className="truncate font-mono text-[11px] font-normal text-ink-muted">{meta}</span>}
      </p>
    </div>
  );
}

const TICKS = [0, 2, 4, 6, 8, 10];

function ScoreColumn({ row, onSelect }: { row: CourseScore; onSelect: () => void }) {
  const failed = row.status === 'FAILED';
  const title = `${row.course.code} · ${row.course.name} · ${row.course.credits} cr · ${
    row.score != null ? row.score.toFixed(1) : UNGRADED_LABEL[row.status] ?? 'No score'
  }`;
  return (
    <button
      type="button"
      onClick={onSelect}
      title={title}
      aria-label={title}
      className="group relative flex h-full min-w-0 flex-1 items-end justify-center rounded-t-md hover:bg-surface-hover"
    >
      {row.score != null ? (
        <span
          className={cn(
            'relative w-full max-w-9 rounded-t-[4px] transition-colors',
            failed
              ? 'border border-b-0 border-red-500 bg-red-500/15'
              : 'bg-brand/85 group-hover:bg-brand',
          )}
          style={{ height: pct(row.score) }}
        >
          <span
            className={cn(
              'absolute inset-x-0 -top-5 text-center text-[11px] font-semibold tabular-nums',
              failed ? 'text-red-600' : 'text-ink-primary',
            )}
          >
            {row.score.toFixed(1)}
          </span>
        </span>
      ) : (
        <span className="flex h-full w-full max-w-9 items-center justify-center rounded-t-[4px] border border-dashed border-line">
          <span className="rotate-180 text-[10px] text-ink-subtle [writing-mode:vertical-rl]">
            {UNGRADED_LABEL[row.status] ?? 'No score'}
          </span>
        </span>
      )}
    </button>
  );
}

/** Columns of scores on a 0-10 plot that fills the height it is given. */
function ScoreColumns({ rows, gpa, onSelect }: { rows: CourseScore[]; gpa: number | null; onSelect: (c: EffectiveCurriculumCourse) => void }) {
  return (
    <div className="mt-3 grid min-h-48 flex-1 grid-cols-[1.25rem_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] gap-x-1.5">
      {/* Y axis */}
      <div className="relative mt-5" aria-hidden>
        {TICKS.map((t) => (
          <span
            key={t}
            className="absolute right-0 translate-y-1/2 text-[10px] font-semibold tabular-nums text-ink-subtle"
            style={{ bottom: pct(t) }}
          >
            {t}
          </span>
        ))}
      </div>

      {/* Plot: room above 10 for the value labels. */}
      <div className="relative mt-5 border-b border-line">
        {TICKS.slice(1).map((t) => (
          <span key={t} className="absolute inset-x-0 border-t border-line-soft" style={{ bottom: pct(t) }} aria-hidden />
        ))}
        <div className="absolute inset-0 flex items-end gap-1.5 px-1">
          {rows.map((r) => (
            <ScoreColumn key={r.course.code} row={r} onSelect={() => onSelect(r.course)} />
          ))}
        </div>
        {gpa != null && (
          <span
            className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-ink-primary/70"
            style={{ bottom: pct(gpa) }}
            aria-hidden
          />
        )}
      </div>

      {/* X axis: course code and credits under each column. */}
      <span />
      <div className="flex gap-1.5 px-1 pt-1.5" aria-hidden>
        {rows.map((r) => (
          <span key={r.course.code} className="min-w-0 flex-1 text-center leading-tight">
            <span className="block truncate font-mono text-[10px] font-medium text-ink-secondary">{r.course.code}</span>
            <span className="block text-[10px] text-ink-subtle">{r.course.credits}cr</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function CurriculumTermScores({ courses, transcriptByCode, attemptsByCode, termCode, onSelectCourse }: Props) {
  const rows = useMemo(
    () => termCourseScores(courses, transcriptByCode, attemptsByCode, termCode),
    [courses, transcriptByCode, attemptsByCode, termCode],
  );
  const gpa = termGpa(rows);
  const graded = rows.filter((r) => r.score != null);
  const top = graded[0];
  const low = graded.length > 1 ? graded[graded.length - 1] : undefined;

  return (
    <section className="flex min-h-0 flex-1 flex-col" aria-label="Course scores">
      <div className="flex items-center justify-between gap-2">
        <p className={studentEyebrowClass}>Course scores</p>
        {gpa != null && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
            <span className="w-3.5 border-t-2 border-dashed border-ink-primary/70" aria-hidden /> Term GPA
          </span>
        )}
      </div>

      <div className="mt-2 grid grid-cols-3 divide-x divide-line-soft rounded-md border border-line bg-surface-page py-2">
        <Figure label="Term GPA" value={gpa != null ? gpa.toFixed(2) : '—'} />
        <Figure label="Highest" value={top?.score != null ? top.score.toFixed(1) : '—'} meta={top?.course.code} />
        <Figure label="Lowest" value={low?.score != null ? low.score.toFixed(1) : '—'} meta={low?.course.code} />
      </div>

      {rows.length === 0 ? (
        <p className="mt-2 rounded-md border border-dashed border-line px-3 py-6 text-center text-xs text-ink-muted">
          No courses in this term yet.
        </p>
      ) : (
        <ScoreColumns rows={rows} gpa={gpa} onSelect={onSelectCourse} />
      )}
    </section>
  );
}
