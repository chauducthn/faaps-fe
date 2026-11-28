import type { CurriculumCourse, TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { RoadmapOrientation } from '../../../ai/types/ai-student';
import { classifyStatus } from '../curriculum/curriculumCourseHelpers';
import { computeNextCalendarSemCode } from '../curriculum/curriculumDraftHelpers';

const SEASONS = ['SP', 'SU', 'FA'] as const;
const SEASON_NAMES: Record<string, string> = { SP: 'Spring', SU: 'Summer', FA: 'Fall' };

export interface GraduationTermOption {
  code: string;
  label: string;
  termsFromNow: number;
  recommended: boolean;
  /** The last term the school allows (FPT: twice the planned study time). */
  isDeadline?: boolean;
}

/** FPT plans 9 terms (English prep not counted); a student may take at most twice that before being dismissed. */
export const PLANNED_TERMS = 9;
export const MAX_STUDY_TERMS = PLANNED_TERMS * 2;

const ENGLISH_PREP_RE = /^(PEN|TRS|LUK)\d/i;

export function advanceSemCode(code: string, steps: number): string {
  const m = /^(SP|SU|FA)(\d{4})$/i.exec(code.trim());
  if (!m) {
    const year = new Date().getFullYear();
    const total = steps;
    return `${SEASONS[total % 3]}${year + Math.floor(total / 3)}`;
  }
  const idx = SEASONS.indexOf(m[1].toUpperCase() as (typeof SEASONS)[number]);
  const total = Number(m[2]) * 3 + idx + steps;
  return `${SEASONS[total % 3]}${Math.floor(total / 3)}`;
}

export function formatSemLong(code: string): string {
  const m = /^(SP|SU|FA)(\d{4})$/i.exec(code.trim());
  if (!m) return code;
  return `${SEASON_NAMES[m[1].toUpperCase()]} ${m[2]}`;
}

export function computeEffectiveCurrentSem(
  rawCourses: CurriculumCourse[],
  transcriptByCode: Map<string, TranscriptRow>,
  profileCurrentSem?: number | null,
): number {
  const bySem = new Map<number, { total: number; passed: number }>();
  for (const c of rawCourses) {
    if (c.semesterNumber < 1) continue;
    const entry = bySem.get(c.semesterNumber) ?? { total: 0, passed: 0 };
    entry.total += 1;
    if (classifyStatus(transcriptByCode.get(c.code.trim().toUpperCase())) === 'PASSED') entry.passed += 1;
    bySem.set(c.semesterNumber, entry);
  }
  let highestCompleted = 0;
  for (const [sem, s] of bySem.entries()) {
    if (s.total > 0 && s.passed === s.total && sem > highestCompleted) highestCompleted = sem;
  }
  const maxSem = Math.max(1, ...Array.from(bySem.keys()));
  return Math.min(maxSem, Math.max(profileCurrentSem ?? 1, highestCompleted + 1));
}

function semRank(code: string): number | null {
  const m = /^(SP|SU|FA)(\d{4})$/i.exec(code.trim());
  return m ? Number(m[2]) * 3 + SEASONS.indexOf(m[1].toUpperCase() as (typeof SEASONS)[number]) : null;
}

/** The first term of the main program: the earliest term with a course that is not English prep. */
export function firstProgramTerm(transcriptByCode: Map<string, TranscriptRow>): string | null {
  let best: { code: string; rank: number } | null = null;
  for (const row of new Set(transcriptByCode.values())) {
    if (ENGLISH_PREP_RE.test(row.courseCode.trim())) continue;
    const code = row.semesterCode?.trim().toUpperCase() ?? '';
    const rank = semRank(code);
    if (rank != null && (!best || rank < best.rank)) best = { code, rank };
  }
  return best?.code ?? null;
}

interface GraduationWindowInput {
  transcriptByCode: Map<string, TranscriptRow>;
  effectiveCurrentSem: number;
  /** Credits still to register (not passed, not being studied now). */
  plannableCredits: number;
  /** Registration limit per term. */
  maxCreditsPerTerm: number;
  maxCurriculumSem?: number;
}

/**
 * Every term the student can graduate in: from the earliest one (studying at the credit limit every term) to
 * the last one the school allows (twice the planned 9 terms, counted from the first term of the main program).
 * The recommended term follows the curriculum pace.
 */
export function buildGraduationTermOptions({
  transcriptByCode,
  effectiveCurrentSem,
  plannableCredits,
  maxCreditsPerTerm,
  maxCurriculumSem = PLANNED_TERMS,
}: GraduationWindowInput): GraduationTermOption[] {
  const nextRaw = computeNextCalendarSemCode(transcriptByCode);
  const startCode = /^(SP|SU|FA)\d{4}$/.test(nextRaw) ? nextRaw : `SP${new Date().getFullYear() + 1}`;
  const startRank = semRank(startCode) ?? 0;
  const earliest = Math.max(1, Math.ceil(Math.max(0, plannableCredits) / Math.max(1, maxCreditsPerTerm)));
  const first = firstProgramTerm(transcriptByCode);
  const deadlineRank = first ? (semRank(first) ?? startRank) + MAX_STUDY_TERMS - 1 : startRank + MAX_STUDY_TERMS - 1;
  const latest = Math.max(earliest, deadlineRank - startRank + 1);
  const paced = Math.max(earliest, Math.min(latest, maxCurriculumSem - effectiveCurrentSem + 1));
  const options: GraduationTermOption[] = [];
  for (let termsFromNow = earliest; termsFromNow <= latest; termsFromNow++) {
    const code = advanceSemCode(startCode, termsFromNow - 1);
    options.push({
      code,
      label: formatSemLong(code),
      termsFromNow,
      recommended: termsFromNow === paced,
      isDeadline: termsFromNow === latest && first != null,
    });
  }
  return options;
}

export interface GpaFeasibility {
  requiredAvg: number | null;
  status: 'DONE' | 'ON_TRACK' | 'AMBITIOUS' | 'UNREALISTIC' | 'NO_DATA';
  message: string;
}

export function evaluateGpaFeasibility(
  currentGpa: number | null,
  passedCredits: number,
  remainingCredits: number,
  targetGpa: number,
): GpaFeasibility {
  if (remainingCredits <= 0) {
    return { requiredAvg: null, status: 'DONE', message: 'All credits completed.' };
  }
  if (currentGpa == null || passedCredits <= 0) {
    return {
      requiredAvg: targetGpa,
      status: targetGpa <= 8.5 ? 'ON_TRACK' : 'AMBITIOUS',
      message: `Aim for ${targetGpa.toFixed(2)} avg in upcoming courses.`,
    };
  }
  const totalCredits = passedCredits + remainingCredits;
  const required = (targetGpa * totalCredits - currentGpa * passedCredits) / remainingCredits;
  if (required <= 0) {
    return { requiredAvg: 5.0, status: 'ON_TRACK', message: 'Already above this target.' };
  }
  if (required > 10) {
    return {
      requiredAvg: required,
      status: 'UNREALISTIC',
      message: `Out of reach · needs ${required.toFixed(2)}/10. Retake low grades or lower the target.`,
    };
  }
  if (required > 8.8) {
    return {
      requiredAvg: required,
      status: 'AMBITIOUS',
      message: `Challenging · ${required.toFixed(2)} avg on ${remainingCredits} cr left`,
    };
  }
  return {
    requiredAvg: required,
    status: 'ON_TRACK',
    message: `Achievable · ${required.toFixed(2)} avg on ${remainingCredits} cr left`,
  };
}

export const ORIENTATION_OPTIONS: {
  value: RoadmapOrientation;
  label: string;
  short: string;
  hint: string;
}[] = [
  { value: 'JOB', label: 'Industry / Job-ready', short: 'Industry', hint: 'Real-world projects, OJT & production portfolio' },
  { value: 'ACADEMIC', label: 'Academic Excellence', short: 'Academic', hint: 'High GPA, honors & deep core foundations' },
  { value: 'RESEARCH', label: 'Research & Graduate', short: 'Research', hint: 'Papers, seminars, labs & master’s prep' },
  { value: 'ENTREPRENEURIAL', label: 'Startup / Product', short: 'Startup', hint: 'Product building, EXE electives & Capstone MVP' },
];

export const GPA_PRESETS = [
  { value: 7.0, label: '7.0', rank: 'Good' },
  { value: 8.0, label: '8.0', rank: 'Very Good' },
  { value: 9.0, label: '9.0', rank: 'Excellent' },
] as const;

const COMMON_ROLES = [
  'Backend Engineer',
  'Frontend Developer',
  'Full-stack Developer',
  'Mobile Developer',
  'DevOps / Cloud Engineer',
  'QA / Automation Engineer',
  'Data Engineer',
  'Data Analyst',
  'Business Analyst',
  'Product Manager',
  'Solution Architect',
  'Embedded Software Engineer',
  'IC Design Engineer',
  'Game Developer',
  'AI / ML Engineer',
  'Security Analyst',
  'UI/UX Designer',
  'Researcher (Master / PhD track)',
  'Startup Founder',
];

/** Job roles to suggest, the ones closest to the major first. */
export function roleSuggestionsForMajor(majorCode?: string | null): string[] {
  const m = (majorCode ?? '').toUpperCase();
  const first = m.startsWith('AI')
    ? ['AI / ML Engineer', 'Data Scientist', 'Computer Vision Engineer', 'NLP / LLM Engineer', 'MLOps Engineer']
    : m.startsWith('IA')
      ? ['Security Analyst', 'Penetration Tester', 'DevSecOps Engineer', 'Cloud Security Engineer', 'SOC Analyst']
      : m.startsWith('GD')
        ? ['UI/UX Designer', 'Product Designer', 'Motion Designer', 'Brand Designer', '3D Artist']
        : ['Backend Engineer', 'Full-stack Developer', 'Mobile Developer', 'Embedded Software Engineer', 'IC Design Engineer'];
  return Array.from(new Set([...first, ...COMMON_ROLES]));
}
