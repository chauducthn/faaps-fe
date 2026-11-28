import { useMemo, useState } from 'react';
import { WarningCircle } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { RoadmapCourse, RoadmapVersionKind, StudyRoadmap } from '../../../ai/types/ai-student';
import {
  studentEyebrowClass,
  studentPaneScrollClass,
  studentPrimaryButtonClass,
  studentSecondaryButtonClass,
  studentSelectClass,
  studentTagClass,
} from '@/shared/components/learning/studentStyles';

const SEASONS = ['SP', 'SU', 'FA'] as const;
/** The school's default credit limit; the server checks the real one and returns warnings. */
const SOFT_CREDIT_LIMIT = 21;

function nextTerm(code: string): string {
  const m = /^(SP|SU|FA)(\d{4})$/.exec(code.trim().toUpperCase());
  if (!m) return code;
  const season = SEASONS.indexOf(m[1] as (typeof SEASONS)[number]);
  const year = Number(m[2]);
  return season === 2 ? `SP${year + 1}` : `${SEASONS[season + 1]}${year}`;
}

function termLabel(code: string): string {
  const m = /^(SP|SU|FA)(\d{4})$/.exec(code);
  if (!m) return code;
  const season = m[1] === 'SP' ? 'Spring' : m[1] === 'SU' ? 'Summer' : 'Fall';
  return `${season} ${m[2]}`;
}

interface Props {
  base: StudyRoadmap;
  basedOn: RoadmapVersionKind;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (terms: { semesterCode: string; courseIds: string[] }[]) => void;
}

/**
 * Moves the courses of a roadmap between terms. The course list is fixed (it is the curriculum's open courses);
 * only the term of each course changes. The server keeps the arrangement and reports what breaks a rule.
 */
export function RoadmapCustomEditor({ base, basedOn, isSaving, onCancel, onSave }: Props) {
  const courses = useMemo(() => {
    const list: { course: RoadmapCourse; term: string }[] = [];
    for (const s of base.semesters) {
      for (const c of s.courses) list.push({ course: c, term: s.semesterCode ?? '' });
    }
    return list;
  }, [base]);

  const [termById, setTermById] = useState<Record<string, string>>(() =>
    Object.fromEntries(courses.map(({ course, term }) => [course.courseId, term])),
  );

  // Every term from the first planned one to two terms past the last, so a course can be pushed later.
  const termOptions = useMemo(() => {
    const codes = base.semesters.map((s) => s.semesterCode).filter((c): c is string => !!c);
    if (codes.length === 0) return [];
    const out = [codes[0]];
    const last = codes[codes.length - 1];
    while (out[out.length - 1] !== last && out.length < 40) out.push(nextTerm(out[out.length - 1]));
    out.push(nextTerm(last));
    out.push(nextTerm(out[out.length - 1]));
    return out;
  }, [base]);
  const termOrder = useMemo(() => new Map(termOptions.map((t, i) => [t, i])), [termOptions]);

  const grouped = useMemo(() => {
    const map = new Map<string, RoadmapCourse[]>();
    for (const { course } of courses) {
      const term = termById[course.courseId];
      map.set(term, [...(map.get(term) ?? []), course]);
    }
    return [...map.entries()].sort((a, b) => (termOrder.get(a[0]) ?? 0) - (termOrder.get(b[0]) ?? 0));
  }, [courses, termById, termOrder]);

  const termOfCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const { course } of courses) map.set(course.courseCode.toUpperCase(), termById[course.courseId]);
    return map;
  }, [courses, termById]);

  const changed = courses.some(({ course, term }) => termById[course.courseId] !== term);

  const handleSave = () => {
    onSave(grouped.map(([semesterCode, list]) => ({ semesterCode, courseIds: list.map((c) => c.courseId) })));
  };

  return (
    <>
      <div className="shrink-0 border-b border-line-soft px-4 py-3">
        <p className="text-sm font-semibold tracking-tight text-ink-primary">
          Customize from the {basedOn === 'AI' ? 'AI' : basedOn === 'CUSTOM' ? 'custom' : 'system'} version
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Move a course to another term. Every course stays in the plan; saving keeps your order and lists anything
          to check.
        </p>
      </div>

      <div className={cn(studentPaneScrollClass, 'space-y-3 p-4')}>
        {grouped.map(([term, list]) => {
          const credits = list.reduce((s, c) => s + c.credits, 0);
          const over = credits > SOFT_CREDIT_LIMIT;
          return (
            <section key={term} className="rounded-lg border border-line" aria-label={`${term} courses`}>
              <header className="flex items-center justify-between gap-2 border-b border-line-soft bg-surface-page px-3 py-2">
                <p className="text-[13px] font-semibold text-ink-primary">
                  <span className="font-mono">{term}</span>
                  <span className="ml-1.5 font-normal text-ink-muted">{termLabel(term)}</span>
                </p>
                <span
                  className={cn(
                    studentTagClass,
                    'font-mono tabular-nums ring-1 ring-inset',
                    over ? 'bg-amber-50 text-amber-700 ring-amber-600/15' : 'bg-white text-ink-muted ring-line',
                  )}
                >
                  {credits} cr
                </span>
              </header>
              <ul className="divide-y divide-line-soft">
                {list.map((course) => {
                  const myIndex = termOrder.get(term) ?? 0;
                  const early = (course.prerequisites ?? []).filter((p) => {
                    const at = termOfCode.get(p.toUpperCase());
                    return at !== undefined && (termOrder.get(at) ?? 0) >= myIndex;
                  });
                  return (
                    <li key={course.courseId} className="flex items-center gap-3 px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-[13px]">
                          <span className="font-mono font-semibold text-ink-primary">{course.courseCode}</span>
                          <span className="font-mono text-[11px] text-ink-subtle">{course.credits} cr</span>
                          {course.retake && (
                            <span className={cn(studentTagClass, 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/15')}>
                              Retake
                            </span>
                          )}
                        </p>
                        <p className="truncate text-xs text-ink-muted" title={course.courseName}>
                          {course.courseName}
                        </p>
                        {early.length > 0 && (
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-amber-700">
                            <WarningCircle className="size-3.5" weight="fill" aria-hidden />
                            Needs {early.join(', ')} finished in an earlier term
                          </p>
                        )}
                      </div>
                      <label className="sr-only" htmlFor={`move-${course.courseId}`}>
                        Move {course.courseCode} to term
                      </label>
                      <select
                        id={`move-${course.courseId}`}
                        value={term}
                        onChange={(e) => setTermById((prev) => ({ ...prev, [course.courseId]: e.target.value }))}
                        className={cn(studentSelectClass(), 'h-8 w-28 shrink-0 py-0 font-mono text-xs')}
                      >
                        {termOptions.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        <p className={cn(studentEyebrowClass, 'pt-1')}>
          Terms over {SOFT_CREDIT_LIMIT} credits are highlighted
        </p>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line-soft bg-surface-page px-4 py-3">
        <button type="button" onClick={onCancel} disabled={isSaving} className={studentSecondaryButtonClass}>
          Cancel
        </button>
        <button type="button" onClick={handleSave} disabled={isSaving} className={studentPrimaryButtonClass}>
          {isSaving ? 'Saving…' : changed ? 'Save & use custom roadmap' : 'Save as custom roadmap'}
        </button>
      </div>
    </>
  );
}
