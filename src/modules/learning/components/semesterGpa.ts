import type { Progress } from '../../academic/services/studentAcademicService';

type SemesterRow = Progress['semesters'][number];

/**
 * The semester GPA, or null when the term has no graded credits yet.
 *
 * The backend reports 0.00 for a term still in progress or a prep term of 0-credit courses. That is not a
 * grade: plotting it draws a false drop to zero, so such a term has no GPA point.
 */
export function gradedSemesterGpa(term: SemesterRow): number | null {
  if (term.semesterGpa == null) return null;
  if (term.semesterGpa === 0 && term.creditsEarned === 0) return null;
  return term.semesterGpa;
}
