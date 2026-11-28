import { describe, expect, it } from 'vitest';
import type { BlockPlacement, TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { EffectiveCurriculumCourse } from './curriculumBlockRules';
import { buildDraftCourses, DRAFT_SEM } from './curriculumDraftHelpers';

function course(code: string, semesterNumber: number, placement?: BlockPlacement): EffectiveCurriculumCourse {
  return {
    code,
    courseId: `id-${code}`,
    name: `Course ${code}`,
    credits: 3,
    semesterNumber,
    defaultSemesterNumber: semesterNumber,
    mandatory: true,
    workload: null,
    groupName: null,
    placement,
  } as unknown as EffectiveCurriculumCourse;
}

const noTranscript = new Map<string, TranscriptRow>();

describe('buildDraftCourses', () => {
  it('keeps a course out of the draft once it is scheduled into a real semester', () => {
    const placement: BlockPlacement = {
      courseCode: 'ENW493c',
      semesterNumber: 7,
      blockCode: 'BLOCK_10W',
      planMode: 'DEFERRED',
      note: null,
    };
    const scheduled = course('ENW493c', 7, placement);
    // The course still has Sem 6 as its default semester, so the auto-include rule
    // would pull it back into the Draft.
    scheduled.defaultSemesterNumber = 6;

    const draft = buildDraftCourses([scheduled], [placement], noTranscript, 6);

    expect(draft.map((c) => c.code)).not.toContain('ENW493c');
  });

  it('still auto-includes courses of the current semester that have no placement', () => {
    const draft = buildDraftCourses([course('OJT202', 6)], [], noTranscript, 6);

    expect(draft.map((c) => c.code)).toContain('OJT202');
    expect(draft[0].semesterNumber).toBe(DRAFT_SEM);
  });

  it('includes a course that was explicitly dropped into the draft', () => {
    const placement: BlockPlacement = {
      courseCode: 'EXE201',
      semesterNumber: DRAFT_SEM,
      blockCode: 'BLOCK_10W',
      planMode: 'DRAFT',
      note: null,
    };
    const draft = buildDraftCourses([course('EXE201', 3, placement)], [placement], noTranscript, 6);

    expect(draft.map((c) => c.code)).toContain('EXE201');
  });
});
