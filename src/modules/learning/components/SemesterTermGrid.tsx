// Student / Semester Summary: the most recent terms in one row (as many as fit: 2, 3 or 4), each with its GPA,
// credits, standing and courses. Older terms stay in the charts above.

import type { Progress, TranscriptRow } from '../../academic/services/studentAcademicService';
import { cn } from '@/shared/lib/utils';
import { studentEyebrowClass, studentTagClass } from '@/shared/components/learning/studentStyles';
import { gradedSemesterGpa } from './semesterGpa';

type SemesterRow = Progress['semesters'][number];

const STANDING_LABEL: Record<string, string> = {
  GOOD: 'Good standing',
  GOOD_STANDING: 'Good standing',
  DEAN_LIST: 'Dean list',
  WARNING: 'Warning',
  PROBATION: 'Probation',
};

/** Course tag per result: failed and studying stand out, passed stays quiet. */
const COURSE_TONE: Record<string, string> = {
  PASSED: 'bg-white text-ink-secondary ring-line',
  EXEMPTED: 'bg-white text-ink-muted ring-line',
  FAILED: 'bg-red-50 text-red-700 ring-red-600/20',
  IN_PROGRESS: 'bg-brand-soft text-brand-ink ring-brand/20',
};

const STATUS_WORD: Record<string, string> = {
  PASSED: 'Passed',
  EXEMPTED: 'Exempted',
  FAILED: 'Failed',
  IN_PROGRESS: 'Studying',
  WITHDRAWN: 'Withdrawn',
};

function courseTitle(row: TranscriptRow): string {
  const score = row.finalScore != null ? ` · ${row.finalScore.toFixed(1)}` : '';
  return `${row.courseCode} ${row.courseName} — ${STATUS_WORD[row.status] ?? row.status}${score}`;
}

export function SemesterTermGrid({ semesters, records }: { semesters: SemesterRow[]; records?: TranscriptRow[] }) {
  const byTerm = new Map<string, TranscriptRow[]>();
  for (const r of records ?? []) {
    if (r.status === 'NOT_TAKEN') continue;
    const key = r.semesterCode.trim().toUpperCase();
    byTerm.set(key, [...(byTerm.get(key) ?? []), r]);
  }
  // The newest terms, oldest on the left like the charts' time axis.
  const terms = semesters.slice(-4);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-semibold tracking-tight text-ink-primary">Recent terms</p>
        <div className="flex items-center gap-3 text-[11px] font-medium text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px] bg-red-500" aria-hidden /> Failed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px] bg-brand" aria-hidden /> Studying
          </span>
        </div>
      </div>

      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {terms.map((term, index) => {
          const courses = byTerm.get(term.code.trim().toUpperCase()) ?? [];
          const failed = courses.filter((c) => c.status === 'FAILED').length;
          const gpa = gradedSemesterGpa(term);
          return (
            <li
              key={term.code}
              className={cn(
                'min-w-0 flex-col gap-2 rounded-md border border-line bg-surface-page p-3',
                // One row only: show the cards the current width has columns for.
                // Narrower screens drop the oldest (leftmost) cards first, so the newest always show.
                terms.length - 1 - index < 2
                  ? 'flex'
                  : terms.length - 1 - index < 3
                    ? 'hidden xl:flex'
                    : 'hidden 2xl:flex',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-[13px] font-semibold text-ink-primary">{term.code}</p>
                  <p className="truncate text-[11px] text-ink-muted">
                    {term.creditsEarned}/{term.creditsEnrolled} cr · {STANDING_LABEL[term.standing] ?? term.standing}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={studentEyebrowClass}>GPA</p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-ink-primary">
                    {gpa != null ? gpa.toFixed(2) : '—'}
                  </p>
                </div>
              </div>
              {courses.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {courses.map((c) => (
                    <span
                      key={c.id}
                      title={courseTitle(c)}
                      className={cn(
                        studentTagClass,
                        'font-mono text-[10px] ring-1 ring-inset',
                        COURSE_TONE[c.status] ?? COURSE_TONE.EXEMPTED,
                      )}
                    >
                      {c.courseCode}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-ink-subtle">No course records for this term</p>
              )}
              {failed > 0 && (
                <p className="text-[11px] font-medium text-red-700">
                  {failed} {failed === 1 ? 'course' : 'courses'} to retake
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
