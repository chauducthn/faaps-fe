// Pure helpers for term progression, per-course score parsing, and live stat preview in RoadmapCustomEditor.

import type { JourneyProgress } from '../../../ai/components/RoadmapTimeline';
import type { RoadmapCourse, RoadmapGoalCheck, StudyRoadmap } from '../../../ai/types/ai-student';
import type { TermTimeLabel } from '../curriculum/CurriculumTermBar';
import type { TermTab } from '../curriculum/curriculumCourseHelpers';

const SEASONS = ['SP', 'SU', 'FA'] as const;

export function nextTerm(code: string): string {
  const m = /^(SP|SU|FA)(\d{4})$/.exec(code.trim().toUpperCase());
  if (!m) return code;
  const season = SEASONS.indexOf(m[1] as (typeof SEASONS)[number]);
  const year = Number(m[2]);
  return season === 2 ? `SP${year + 1}` : `${SEASONS[season + 1]}${year}`;
}

export function termLabel(code: string): string {
  const m = /^(SP|SU|FA)(\d{4})$/.exec(code);
  if (!m) return code;
  const season = m[1] === 'SP' ? 'Spring' : m[1] === 'SU' ? 'Summer' : 'Fall';
  return `${season} ${m[2]}`;
}

export function shortTermCode(code: string): string {
  const m = /^(SP|SU|FA)(\d{4})$/.exec(code.trim().toUpperCase());
  return m ? `${m[1]}${m[2].slice(2)}` : code;
}

export function buildTermOptions(base: StudyRoadmap): string[] {
  const codes = base.semesters.map((s) => s.semesterCode).filter((c): c is string => !!c);
  if (codes.length === 0) return [];
  const out = [codes[0]];
  const last = codes[codes.length - 1];
  while (out[out.length - 1] !== last && out.length < 40) out.push(nextTerm(out[out.length - 1]));
  out.push(nextTerm(last));
  out.push(nextTerm(out[out.length - 1]));
  return out;
}

export function buildCustomTermTabs(grouped: [string, RoadmapCourse[]][]) {
  const termTabs: TermTab[] = [];
  const termLabels = new Map<string, TermTimeLabel>();
  grouped.forEach(([term, list], idx) => {
    termTabs.push({
      id: term,
      label: term,
      sem: idx + 1,
      courses: [],
      credits: list.reduce((s, c) => s + c.credits, 0),
      passed: 0,
      allPassed: false,
    });
    termLabels.set(term, { short: shortTermCode(term) });
  });
  return { termTabs, termLabels };
}

export function parseScoreInput(raw: string | undefined): { value: number | null; invalid: boolean } {
  const trimmed = (raw ?? '').trim();
  if (trimmed === '') return { value: null, invalid: false };
  const num = Number(trimmed);
  if (Number.isNaN(num) || num < 0 || num > 10) return { value: null, invalid: true };
  return { value: Math.round(num * 10) / 10, invalid: false };
}

export function computeTermTargetGpa(courses: RoadmapCourse[], scoreById: Record<string, string>): number | null {
  let points = 0;
  let credits = 0;
  for (const c of courses) {
    const { value, invalid } = parseScoreInput(scoreById[c.courseId]);
    if (!invalid && value != null && c.credits > 0) {
      points += value * c.credits;
      credits += c.credits;
    }
  }
  return credits > 0 ? Math.round((points / credits) * 100) / 100 : null;
}

export function computeProjectedGpa(
  grouped: [string, RoadmapCourse[]][],
  scoreById: Record<string, string>,
  progress?: JourneyProgress,
  fallbackCurrentGpa?: number | null,
): number | null {
  let planPoints = 0;
  let planCredits = 0;
  for (const [, list] of grouped) {
    for (const c of list) {
      const { value, invalid } = parseScoreInput(scoreById[c.courseId]);
      if (!invalid && value != null && c.credits > 0) {
        planPoints += value * c.credits;
        planCredits += c.credits;
      }
    }
  }
  if (planCredits === 0) return null;
  const currentGpa = progress?.currentGpa ?? fallbackCurrentGpa ?? null;
  const passed = progress?.passedCredits ?? 0;
  const basePoints = currentGpa != null && passed > 0 ? currentGpa * passed : 0;
  const baseCredits = currentGpa != null && passed > 0 ? passed : 0;
  return Math.round(((basePoints + planPoints) / (baseCredits + planCredits)) * 100) / 100;
}

function termOrdinal(code: string | null | undefined): number | null {
  if (!code) return null;
  const m = /^(SP|SU|FA)(\d{4})$/.exec(code.trim().toUpperCase());
  if (!m) return null;
  const season = SEASONS.indexOf(m[1] as (typeof SEASONS)[number]);
  return Number(m[2]) * 3 + season;
}

export function computeRequiredAverage(
  currentGpa: number | null,
  passedCredits: number,
  remainingCredits: number,
  targetGpa: number | null,
): number | null {
  if (targetGpa == null || remainingCredits <= 0) return null;
  const earned = currentGpa == null || passedCredits <= 0 ? 0 : currentGpa * passedCredits;
  const total = passedCredits + remainingCredits;
  if (total <= 0) return null;
  return Math.round(((targetGpa * total - earned) / remainingCredits) * 100) / 100;
}

export function buildCustomPreview(
  base: StudyRoadmap,
  grouped: [string, RoadmapCourse[]][],
  targetGpa: number | null,
  scoreById: Record<string, string>,
  progress?: JourneyProgress,
): StudyRoadmap {
  const totalCredits = grouped.reduce((sum, [, list]) => sum + list.reduce((s, c) => s + c.credits, 0), 0);
  const projected = grouped.length > 0 ? grouped[grouped.length - 1][0] : null;
  const baseCheck = base.goalCheck ?? null;
  const targetTerm = baseCheck?.targetGraduationTerm ?? null;

  let onTrack: boolean | null = baseCheck?.onTrack ?? null;
  const projOrd = termOrdinal(projected);
  const targetOrd = termOrdinal(targetTerm);
  if (projOrd != null && targetOrd != null) {
    onTrack = projOrd <= targetOrd;
  }

  const currentGpa = progress?.currentGpa ?? baseCheck?.currentGpa ?? null;
  const passedCredits = progress?.passedCredits ?? 0;
  const remainingCredits = progress?.remainingCredits ?? baseCheck?.remainingCredits ?? totalCredits;
  const projectedGpa = computeProjectedGpa(grouped, scoreById, progress, currentGpa);
  const effectiveTarget = targetGpa ?? projectedGpa;
  const requiredAverageScore = computeRequiredAverage(currentGpa, passedCredits, remainingCredits, effectiveTarget);

  const goalCheck: RoadmapGoalCheck | null =
    baseCheck || effectiveTarget != null
      ? {
          startTerm: baseCheck?.startTerm ?? (grouped[0]?.[0] ?? null),
          targetGraduationTerm: targetTerm,
          projectedGraduationTerm: projected,
          onTrack,
          remainingCredits,
          recommendedCreditsPerTerm:
            grouped.length > 0 ? Math.ceil(totalCredits / grouped.length) : (baseCheck?.recommendedCreditsPerTerm ?? 0),
          currentGpa,
          targetGpa: effectiveTarget,
          requiredAverageScore,
          retakeCount: baseCheck?.retakeCount ?? 0,
        }
      : null;

  return {
    ...base,
    totalSemesters: grouped.length,
    totalCredits,
    goalCheck,
  };
}
