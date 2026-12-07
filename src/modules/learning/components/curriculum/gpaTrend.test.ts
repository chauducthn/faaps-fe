import { describe, expect, it } from 'vitest';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { EffectiveCurriculumCourse } from './curriculumBlockRules';
import { gpaBySemester, gpaByTerm, shortTermCode } from './gpaTrend';

const course = (code: string, sem: number, credits = 3) =>
  ({ courseId: code, code, name: code, credits, semesterNumber: sem, mandatory: true, groupName: null }) as EffectiveCurriculumCourse;
const row = (code: string, finalScore: number | null, status = 'PASSED') =>
  ({ id: code, courseCode: code, courseName: code, credits: 3, semesterCode: 'FA2024', semesterName: '', finalScore, status, attemptNumber: 1, creditsEarned: 3 }) as TranscriptRow;

describe('gpaBySemester', () => {
  it('weights by credits, keeps a running cumulative and stops after the last graded semester', () => {
    const courses = [course('AAA101', 1, 3), course('BBB101', 1, 1), course('CCC201', 2), course('DDD301', 3), course('PRE001', -1)];
    const map = new Map([
      ['AAA101', row('AAA101', 8)],
      ['BBB101', row('BBB101', 4)],
      ['CCC201', row('CCC201', 6, 'FAILED')],
      ['PRE001', row('PRE001', 9)],
    ]);
    const points = gpaBySemester(courses, map);
    expect(points.map((p) => p.label)).toEqual(['Sem 1', 'Sem 2']);
    expect(points[0]).toMatchObject({ gpa: 7, cumulative: 7, credits: 4 });
    expect(points[1]).toMatchObject({ gpa: 6, cumulative: 6.57, credits: 3 });
  });

  it('gives no grade to courses still in progress', () => {
    const points = gpaBySemester([course('AAA101', 1)], new Map([['AAA101', row('AAA101', null, 'IN_PROGRESS')]]));
    expect(points).toEqual([]);
  });
});

describe('gpaByTerm', () => {
  it('shortens codes and drops terms without any GPA', () => {
    const base = { name: '', creditsEnrolled: 3, standing: 'GOOD' };
    const points = gpaByTerm([
      { ...base, code: 'SU2024', creditsEarned: 0, semesterGpa: 0, cumulativeGpa: 0 },
      { ...base, code: 'FA2024', creditsEarned: 3, semesterGpa: 7.5, cumulativeGpa: 7.5 },
    ]);
    expect(points).toEqual([{ key: 'FA2024', label: 'FA24', gpa: 7.5, cumulative: 7.5, credits: 3 }]);
    expect(shortTermCode('Spring2025')).toBe('Spring2025');
  });
});

describe('termCourseScores', () => {
  it('sorts best first, keeps ungraded last and weights the term GPA by credits', async () => {
    const { termCourseScores, termGpa } = await import('./gpaTrend');
    const courses = [course('AAA101', 1, 3), course('BBB101', 1, 1), course('CCC101', 1, 3)];
    const map = new Map([
      ['AAA101', row('AAA101', 6)],
      ['BBB101', row('BBB101', 10)],
      ['CCC101', row('CCC101', null, 'IN_PROGRESS')],
    ]);
    const scores = termCourseScores(courses, map, new Map());
    expect(scores.map((s) => s.course.code)).toEqual(['BBB101', 'AAA101', 'CCC101']);
    expect(termGpa(scores)).toBe(7);
  });

  it('shows the attempt taken in the viewed calendar term', async () => {
    const { termCourseScores } = await import('./gpaTrend');
    const fail = { ...row('ECI101', 3.5, 'FAILED'), semesterCode: 'SU2025', attemptNumber: 1 };
    const pass = { ...row('ECI101', 7, 'PASSED'), semesterCode: 'FA2025', attemptNumber: 2 };
    const scores = termCourseScores([course('ECI101', 3)], new Map([['ECI101', pass]]), new Map([['ECI101', { attempts: [fail, pass] }]]), 'SU2025');
    expect(scores[0]).toMatchObject({ score: 3.5, status: 'FAILED', attemptNumber: 1 });
  });
});
