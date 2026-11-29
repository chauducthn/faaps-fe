// Guards the prerequisite rules of the Draft term with a real case: DCD301 requires ECI101.
import { describe, expect, it } from 'vitest';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { EffectiveCurriculumCourse, RegularBlockMeta } from './curriculumBlockRules';
import { buildDraftCourses, DRAFT_SEM, evaluateDraftPlacement } from './curriculumDraftHelpers';

const course = (code: string, defaultSem: number): EffectiveCurriculumCourse =>
  ({
    courseId: code,
    code,
    name: code,
    credits: 3,
    semesterNumber: defaultSem,
    defaultSemesterNumber: defaultSem,
    mandatory: true,
    groupName: null,
  }) as EffectiveCurriculumCourse;

const ECI101 = course('ECI101', 5);
const DCD301 = course('DCD301', 7);
const MIP201 = course('MIP201', 7);
const all = [ECI101, DCD301, MIP201];
const failedEci = new Map<string, TranscriptRow>([
  ['ECI101', { id: 'r', courseCode: 'ECI101', courseName: '', credits: 3, semesterCode: 'SU2025', semesterName: '', finalScore: 0, status: 'FAILED', attemptNumber: 1, creditsEarned: 0 }],
]);
const PREREQS = { DCD301: ['ECI101'] };
const blocks: RegularBlockMeta[] = [
  { code: 'BLOCK_10W', name: 'Block 10W', shortName: 'Block 10W', blockType: 'MAIN', durationWeeks: 10, maxCourses: 6, maxCredits: 21, tone: 'main' },
  { code: 'BLOCK_3W', name: 'Block 3W', shortName: 'Block 3W', blockType: 'INTENSIVE', durationWeeks: 3, maxCourses: 2, maxCredits: 6, tone: 'main' },
] as RegularBlockMeta[];

describe('Draft prerequisite rules (DCD301 needs ECI101)', () => {
  it('does not auto-add DCD301 to the Draft while ECI101 is not passed', () => {
    const draft = buildDraftCourses(all, [], failedEci, 7, PREREQS, new Set());
    expect(draft.map((c) => c.code)).toEqual(['MIP201']);
  });

  it('without the prerequisite in the data, DCD301 is added (the reported case)', () => {
    const draft = buildDraftCourses(all, [], failedEci, 7, {}, new Set());
    expect(draft.map((c) => c.code)).toEqual(['DCD301', 'MIP201']);
  });

  it('refuses DCD301 in the same 10W block as ECI101 and points to the later 3W block', () => {
    const eciInDraft = { ...ECI101, semesterNumber: DRAFT_SEM, placement: { semesterNumber: DRAFT_SEM, blockCode: 'BLOCK_10W', planMode: 'DRAFT' } } as EffectiveCurriculumCourse;
    const result = evaluateDraftPlacement(DCD301, blocks[0], [eciInDraft], all, PREREQS, new Set(), blocks);
    expect(result.error).toMatch(/DCD301 cannot run in parallel with prerequisite ECI101/);
    expect(evaluateDraftPlacement(DCD301, blocks[1], [eciInDraft], all, PREREQS, new Set(), blocks).error).toBeNull();
  });

  it('adding ECI101 to the Draft ejects a DCD301 already there', () => {
    const dcdInDraft = { ...DCD301, semesterNumber: DRAFT_SEM } as EffectiveCurriculumCourse;
    const result = evaluateDraftPlacement(ECI101, blocks[0], [dcdInDraft], all, PREREQS, new Set(), blocks);
    expect(result.ejectCodes).toEqual(['DCD301']);
  });
});
