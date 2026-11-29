import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CourseGradeSheet } from '../../../academic/services/studentAcademicService';
import { studentAcademicService } from '../../../academic/services/studentAcademicService';
import { CourseGradesPanel } from './CourseGradesPanel';

const sheet: CourseGradeSheet = {
  courseId: 'c1',
  courseCode: 'PRF192',
  courseName: 'Programming Fundamentals',
  credits: 3,
  passMark: 5,
  fromSyllabus: true,
  columns: [
    { key: 'c1-1', name: 'Assignment', category: 'on-going', weight: 40, minScore: null, mustBePositive: true, finalExam: false, score: 8, meetsCriteria: true },
    { key: 'c2-1', name: 'Practical Exam', category: 'Final exam', weight: 60, minScore: 4, mustBePositive: false, finalExam: true, score: null, meetsCriteria: true },
  ],
  average: 8,
  complete: false,
  status: 'IN_PROGRESS',
  issues: [],
  neededOnFinal: 4,
  transcriptStatus: null,
  transcriptScore: null,
  updatedAt: '2026-11-30T01:00:00',
  syncedToTranscript: false,
};

const renderPanel = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <CourseGradesPanel courseId="c1" />
    </QueryClientProvider>,
  );

describe('CourseGradesPanel', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(studentAcademicService, 'courseGrades').mockResolvedValue(sheet);
  });

  it('shows every column with its weight and criteria, and what the final exam needs', async () => {
    renderPanel();
    expect(await screen.findByText('Practical Exam')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
    expect(screen.getByText('≥ 4')).toBeInTheDocument();
    expect(screen.getByLabelText('Mark for Assignment')).toHaveValue('8');
    expect(screen.getByText('To pass, the final exam needs at least 4.00.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save marks' })).toBeDisabled();
  });

  it('updates the result while typing and saves the marks', async () => {
    const saved: CourseGradeSheet = {
      ...sheet,
      columns: sheet.columns.map((c) => (c.key === 'c2-1' ? { ...c, score: 7 } : c)),
      average: 7.4,
      complete: true,
      status: 'PASSED',
      neededOnFinal: null,
      transcriptStatus: 'PASSED',
      transcriptScore: 7.4,
      updatedAt: '2026-11-30T01:05:00',
      syncedToTranscript: true,
    };
    const save = vi.spyOn(studentAcademicService, 'saveCourseGrades').mockResolvedValue(saved);
    renderPanel();
    fireEvent.change(await screen.findByLabelText('Mark for Practical Exam'), { target: { value: '7' } });
    expect(screen.getByText('7.40')).toBeInTheDocument();
    expect(screen.getByText('Passed')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save marks' }));
    await waitFor(() => expect(save).toHaveBeenCalledWith('c1', { 'c1-1': 8, 'c2-1': 7 }, null));
  });

  it('refuses marks outside 0-10', async () => {
    renderPanel();
    fireEvent.change(await screen.findByLabelText('Mark for Practical Exam'), { target: { value: '12' } });
    expect(screen.getByText('Marks are numbers from 0 to 10.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save marks' })).toBeDisabled();
  });
});

describe('CourseGradesPanel for a finished course with only its final mark', () => {
  it('shows the transcript result and keeps the columns optional', async () => {
    vi.restoreAllMocks();
    vi.spyOn(studentAcademicService, 'courseGrades').mockResolvedValue({
      ...sheet,
      columns: sheet.columns.map((c) => ({ ...c, score: null })),
      average: null,
      status: 'NOT_STARTED',
      neededOnFinal: null,
      transcriptStatus: 'PASSED',
      transcriptScore: 7,
    });
    renderPanel();
    expect(await screen.findByText('Final result')).toBeInTheDocument();
    expect(screen.getByText('7.00')).toBeInTheDocument();
    expect(screen.getByText('Passed')).toBeInTheDocument();
    expect(screen.getByText(/only the final mark is recorded/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Mark for Assignment'), { target: { value: '6' } });
    fireEvent.change(screen.getByLabelText('Mark for Practical Exam'), { target: { value: '6' } });
    expect(screen.getByText(/Saving replaces the transcript mark/)).toBeInTheDocument();
  });
});
