// GPA points for the All terms overview: per curriculum semester (Sem 1..N) or per calendar term (FA24, SP25…).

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
  /** Graded credits behind `gpa`. */
  credits: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** FA2024 -> FA24; anything else is left as it is. */
export function shortTermCode(code: string): string {
  const m = /(SP|SU|FA)\s*(?:20)?(\d{2})/i.exec(code);
  return m ? `${m[1].toUpperCase()}${m[2]}` : code;
}

/**
 * GPA per curriculum semester, from the latest graded attempt of each course placed in it.
 *
 * Credit-weighted, like the transcript GPA. Courses without credits (prep, PE…) and courses without a final
 * score (exempted, still studying) carry no grade. Semesters after the last graded one are left out, so the
 * line does not trail into empty future terms.
 */
export function gpaBySemester(courses: EffectiveCurriculumCourse[], transcriptByCode: Map<string, TranscriptRow>): GpaPoint[] {
  const bySem = new Map<number, { points: number; credits: number }>();
  for (const c of courses) {
    if (c.semesterNumber <= 0) continue;
    const entry = bySem.get(c.semesterNumber) ?? { points: 0, credits: 0 };
    bySem.set(c.semesterNumber, entry);
    const row = transcriptByCode.get(c.code.trim().toUpperCase());
    const status = classifyStatus(row);
    if (!row || row.finalScore == null || c.credits <= 0 || (status !== 'PASSED' && status !== 'FAILED')) continue;
    entry.points += row.finalScore * c.credits;
    entry.credits += c.credits;
  }

  const sems = [...bySem.keys()].sort((a, b) => a - b);
  let lastGraded = -1;
  sems.forEach((s, i) => {
    if (bySem.get(s)!.credits > 0) lastGraded = i;
  });

  let points = 0;
  let credits = 0;
  return sems.slice(0, lastGraded + 1).map((s) => {
    const e = bySem.get(s)!;
    points += e.points;
    credits += e.credits;
    return {
      key: `sem-${s}`,
      label: `Sem ${s}`,
      gpa: e.credits > 0 ? round2(e.points / e.credits) : null,
      cumulative: credits > 0 ? round2(points / credits) : null,
      credits: e.credits,
    };
  });
}

/** GPA per calendar term, as the transcript reports it. */
export function gpaByTerm(semesters: Progress['semesters']): GpaPoint[] {
  return semesters
    .map((s) => ({
      key: s.code || s.name,
      label: shortTermCode(s.code || s.name),
      gpa: gradedSemesterGpa(s),
      cumulative: s.cumulativeGpa != null && s.cumulativeGpa > 0 ? s.cumulativeGpa : null,
      credits: s.creditsEarned,
    }))
    .filter((p) => p.gpa != null || p.cumulative != null);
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
