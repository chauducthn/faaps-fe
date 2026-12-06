// GPA points for the All terms overview: one per calendar term the student took part in (FA24, SP25…).

import type { Progress, TranscriptRow } from '../../../academic/services/studentAcademicService';
import { gradedSemesterGpa } from '../semesterGpa';
import type { EffectiveCurriculumCourse } from './curriculumBlockRules';
import { classifyStatus } from './curriculumCourseHelpers';

export interface GpaPoint {
  key: string;
  label: string;
  /** GPA of this semester / term alone; null when nothing in it is graded yet. */
  gpa: number | null;
  /** Running GPA up to and including this point. */
  cumulative: number | null;
  /** Credits earned in this term. */
  credits: number;
  /** Number of courses the student enrolled in this term. */
  enrolled: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** FA2024 -> FA24; anything else is left as it is. */
export function shortTermCode(code: string): string {
  const m = /(SP|SU|FA)\s*(?:20)?(\d{2})/i.exec(code);
  return m ? `${m[1].toUpperCase()}${m[2]}` : code;
}

/** GPA per calendar term, as the transcript reports it. */
export function gpaByTerm(semesters: Progress['semesters'], records: TranscriptRow[] = []): GpaPoint[] {
  const enrolledByTerm = new Map<string, Set<string>>();
  for (const r of records) {
    if (!r.semesterCode) continue;
    const set = enrolledByTerm.get(r.semesterCode) ?? new Set<string>();
    set.add(r.courseCode.trim().toUpperCase());
    enrolledByTerm.set(r.semesterCode, set);
  }
  return semesters
    .map((s) => ({
      key: s.code || s.name,
      label: shortTermCode(s.code || s.name),
      gpa: gradedSemesterGpa(s),
      cumulative: s.cumulativeGpa != null && s.cumulativeGpa > 0 ? s.cumulativeGpa : null,
      credits: s.creditsEarned,
      enrolled: enrolledByTerm.get(s.code)?.size ?? 0,
    }))
    .filter((p) => p.gpa != null);
}

export interface CourseScore {
  course: EffectiveCurriculumCourse;
  /** Final score of the attempt shown; null when there is none yet. */
  score: number | null;
  status: ReturnType<typeof classifyStatus>;
  attemptNumber: number | null;
}

/**
 * Scores of the courses in one term, best first, ungraded last.
 *
 * In My Journey a calendar term shows the attempt taken in that term (`termCode`), so a course failed there
 * and passed later still shows the fail; otherwise the latest attempt is shown.
 */
export function termCourseScores(
  courses: EffectiveCurriculumCourse[],
  transcriptByCode: Map<string, TranscriptRow>,
  attemptsByCode: Map<string, { attempts: TranscriptRow[] }>,
  termCode?: string,
): CourseScore[] {
  const rows = courses.map((course) => {
    const key = course.code.trim().toUpperCase();
    const inTerm = termCode
      ? [...(attemptsByCode.get(key)?.attempts ?? [])].reverse().find((a) => a.semesterCode === termCode)
      : undefined;
    const row = inTerm ?? transcriptByCode.get(key);
    const status = classifyStatus(row);
    const graded = status === 'PASSED' || status === 'FAILED';
    return { course, score: graded ? row?.finalScore ?? null : null, status, attemptNumber: row?.attemptNumber ?? null };
  });
  return rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
}

/** Credit-weighted GPA of graded courses with credits; null when none. */
export function termGpa(scores: CourseScore[]): number | null {
  let points = 0;
  let credits = 0;
  for (const s of scores) {
    if (s.score == null || s.course.credits <= 0) continue;
    points += s.score * s.course.credits;
    credits += s.course.credits;
  }
  return credits > 0 ? round2(points / credits) : null;
}
