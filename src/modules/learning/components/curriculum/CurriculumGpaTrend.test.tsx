import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { EffectiveCurriculumCourse } from './curriculumBlockRules';
import { CurriculumGpaTrend } from './CurriculumGpaTrend';

const course = (code: string, sem: number) =>
  ({ courseId: code, code, name: code, credits: 3, semesterNumber: sem, mandatory: true, groupName: null }) as EffectiveCurriculumCourse;
const row = (code: string, finalScore: number) =>
  ({ id: code, courseCode: code, courseName: code, credits: 3, semesterCode: 'FA2024', semesterName: '', finalScore, status: 'PASSED', attemptNumber: 1, creditsEarned: 3 }) as TranscriptRow;

const courses = [course('AAA101', 1), course('BBB201', 2)];
const transcript = new Map([
  ['AAA101', row('AAA101', 7)],
  ['BBB201', row('BBB201', 8)],
]);
const base = { name: '', creditsEnrolled: 3, creditsEarned: 3, standing: 'GOOD' };
const semesters = [
  { ...base, code: 'FA2024', semesterGpa: 6, cumulativeGpa: 6 },
  { ...base, code: 'SP2025', semesterGpa: 9, cumulativeGpa: 7.5 },
];

describe('CurriculumGpaTrend', () => {
  it('follows curriculum semesters in the Curriculum view', () => {
    render(<CurriculumGpaTrend courses={courses} transcriptByCode={transcript} semesters={semesters} axis="semester" />);
    expect(screen.getByText('By semester')).toBeInTheDocument();
    expect(screen.getByText('Latest · Sem 2')).toBeInTheDocument();
    expect(screen.getByText('7.50')).toBeInTheDocument();
  });

  it('follows calendar terms in My Journey', () => {
    render(<CurriculumGpaTrend courses={courses} transcriptByCode={transcript} semesters={semesters} axis="term" />);
    expect(screen.getByText('By term')).toBeInTheDocument();
    expect(screen.getByText('Latest · SP25')).toBeInTheDocument();
    expect(screen.getByText('Best · SP25')).toBeInTheDocument();
  });
});

describe('CurriculumGpaTrend focused on one term', () => {
  it('describes the viewed semester and its change', () => {
    render(<CurriculumGpaTrend courses={courses} transcriptByCode={transcript} semesters={semesters} axis="semester" focusLabel="Sem 2" />);
    expect(screen.getAllByText('Semester GPA').length).toBeGreaterThan(0);
    expect(screen.getByText('Cumulative after Sem 2')).toBeInTheDocument();
    expect(screen.getByTitle('vs Sem 1')).toBeInTheDocument();
  });

  it('says a term is not graded yet', () => {
    render(<CurriculumGpaTrend courses={courses} transcriptByCode={transcript} semesters={semesters} axis="term" focusLabel="SU25" />);
    expect(screen.getByText('Not graded yet')).toBeInTheDocument();
    expect(screen.getByText('Cumulative now')).toBeInTheDocument();
  });
});
