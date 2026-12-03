// Groups submitted study plan courses by semester code (stored in course.notes) for multi-term review.

import type { CurriculumPlan } from '../../../academic/services/studentAcademicService';

export type PlanCourseItem = CurriculumPlan['courses'][number];

export interface PlanCourseGroup {
  semesterCode: string | null;
  courses: PlanCourseItem[];
  credits: number;
}

const TERM_RE = /^(SP|SU|FA)(\d{4})$/i;
const SEASON_ORDER: Record<string, number> = { SP: 0, SU: 1, FA: 2 };

function termSortKey(code: string): number {
  const m = TERM_RE.exec(code.trim());
  if (!m) return Number.MAX_SAFE_INTEGER;
  return Number(m[2]) * 10 + (SEASON_ORDER[m[1].toUpperCase()] ?? 9);
}

export function groupPlanCoursesBySemester(courses: PlanCourseItem[]): PlanCourseGroup[] {
  const map = new Map<string, PlanCourseItem[]>();
  let hasTermTags = false;

  for (const course of courses) {
    const raw = course.notes?.trim().toUpperCase() ?? '';
    const key = TERM_RE.test(raw) ? raw : '';
    if (key) hasTermTags = true;
    const bucket = map.get(key) ?? [];
    bucket.push(course);
    map.set(key, bucket);
  }

  if (!hasTermTags) {
    return [{
      semesterCode: null,
      courses,
      credits: courses.reduce((sum, c) => sum + c.credits, 0),
    }];
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => {
      if (!a) return 1;
      if (!b) return -1;
      return termSortKey(a) - termSortKey(b);
    })
    .map(([code, items]) => ({
      semesterCode: code || 'Other',
      courses: items,
      credits: items.reduce((sum, c) => sum + c.credits, 0),
    }));
}

export function buildAdvisorChecks(
  groups: PlanCourseGroup[],
  totalCredits: number,
  courseCodes: string[],
  totalCreditsEarned: number,
): string[] {
  const checks: string[] = [];
  if (groups.length > 1) {
    for (const g of groups) {
      if (g.semesterCode && g.credits > 20) {
        checks.push(`${g.semesterCode} credit load is heavy (${g.credits} cr) — verify student capacity.`);
      }
    }
  } else {
    if (totalCredits < 14) {
      checks.push(`Credit load is light (${totalCredits} cr) — confirm the student meets full-time requirements.`);
    }
    if (totalCredits > 20) {
      checks.push(`Credit load is heavy (${totalCredits} cr) — recommend dropping 1 course unless GPA ≥ 8.0.`);
    }
  }
  if (courseCodes.includes('OJT401') && totalCreditsEarned < 90) {
    checks.push('OJT401 normally requires ~90+ earned credits — verify eligibility before approving.');
  }
  return checks;
}
