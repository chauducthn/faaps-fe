import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import { CurriculumGpaTrend } from './CurriculumGpaTrend';

const row = (code: string, term: string) =>
  ({ id: code, courseCode: code, courseName: code, credits: 3, semesterCode: term, semesterName: '', finalScore: 7, status: 'PASSED', attemptNumber: 1, creditsEarned: 3 }) as TranscriptRow;

const base = { name: '', creditsEnrolled: 3, creditsEarned: 3, standing: 'GOOD' };
const semesters = [
  { ...base, code: 'FA2024', semesterGpa: 6, cumulativeGpa: 6 },
  { ...base, code: 'SP2025', semesterGpa: 9, cumulativeGpa: 7.5 },
];
const records = [row('AAA101', 'FA2024'), row('BBB201', 'SP2025'), row('CCC201', 'SP2025')];

describe('CurriculumGpaTrend', () => {
  it('follows the terms the student took part in', () => {
    render(<CurriculumGpaTrend semesters={semesters} records={records} />);
    expect(screen.getByText('By term')).toBeInTheDocument();
    expect(screen.getByText('Latest · SP25')).toBeInTheDocument();
    expect(screen.getByText('Best · SP25')).toBeInTheDocument();
  });

  it('describes the viewed term and its change', () => {
    render(<CurriculumGpaTrend semesters={semesters} records={records} focusLabel="SP25" />);
    expect(screen.getByText('Cumulative after SP25')).toBeInTheDocument();
    expect(screen.getByTitle('vs FA24')).toBeInTheDocument();
  });

  it('says a term is not graded yet', () => {
    render(<CurriculumGpaTrend semesters={semesters} records={records} focusLabel="SU25" />);
    expect(screen.getByText('Not graded yet')).toBeInTheDocument();
    expect(screen.getByText('Cumulative now')).toBeInTheDocument();
  });
});
