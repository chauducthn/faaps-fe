import { describe, expect, it } from 'vitest';
import type { GradeColumn } from '../../../academic/services/studentAcademicService';
import { computeGrades, criteriaLabel, parseMark } from './courseGradeMath';

const col = (key: string, weight: number, extra: Partial<GradeColumn> = {}): GradeColumn => ({
  key,
  name: key,
  category: 'on-going',
  weight,
  minScore: null,
  mustBePositive: true,
  finalExam: false,
  score: null,
  meetsCriteria: true,
  ...extra,
});

const columns = [col('lab', 40), col('pt', 20), col('fe', 40, { mustBePositive: false, minScore: 4, finalExam: true, name: 'Final exam' })];

describe('computeGrades', () => {
  it('passes when every column is in, the average reaches the pass mark and criteria hold', () => {
    const r = computeGrades(columns, { lab: 7, pt: 6, fe: 6 }, 5);
    expect(r).toMatchObject({ average: 6.4, complete: true, status: 'PASSED', issues: [] });
  });

  it('fails on a final exam below its minimum whatever the average', () => {
    const r = computeGrades(columns, { lab: 10, pt: 10, fe: 3 }, 5);
    expect(r.status).toBe('FAILED');
    expect(r.issues).toEqual(['Final exam needs at least 4']);
    expect(r.failingKeys.has('fe')).toBe(true);
  });

  it('gives the running average and the mark the final exam still needs', () => {
    const r = computeGrades(columns, { lab: 5, pt: 4, fe: null }, 5);
    expect(r).toMatchObject({ status: 'IN_PROGRESS', complete: false, average: 4.67 });
    // (5*100 - 280) / 40 = 5.5
    expect(r.neededOnFinal).toBe(5.5);
  });

  it('reads typed marks and labels criteria', () => {
    expect(parseMark('7,5')).toBe(7.5);
    expect(parseMark('')).toBeNull();
    expect(parseMark('11')).toBeNaN();
    expect(criteriaLabel(columns[0])).toBe('> 0');
    expect(criteriaLabel(columns[2])).toBe('≥ 4');
  });
});
