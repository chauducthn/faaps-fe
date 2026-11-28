import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { RoadmapCourse, RoadmapVersions, StudyRoadmap } from '../../../ai/types/ai-student';
import { RoadmapVersionWorkspace } from './RoadmapVersionWorkspace';

const course = (id: string, code: string, prerequisites: string[] = []): RoadmapCourse => ({
  courseId: id,
  courseCode: code,
  courseName: `${code} name`,
  credits: 3,
  categoryName: null,
  isMandatory: true,
  priority: 'MEDIUM',
  status: 'PLANNED',
  reason: 'reason',
  prerequisites,
});

const roadmap = (title: string, modelName: string): StudyRoadmap => ({
  id: title,
  studentId: 's',
  title,
  summary: `${title} summary`,
  generatedAt: '2026-11-28T10:00:00',
  modelName,
  confidenceScore: null,
  totalSemesters: 2,
  totalCredits: 6,
  semesters: [
    { semesterNumber: 1, semesterCode: 'SP2027', title: 'Spring 2027', totalCredits: 3, status: 'PLANNED', courses: [course('a', 'PRF192')], note: null },
    { semesterNumber: 2, semesterCode: 'SU2027', title: 'Summer 2027', totalCredits: 3, status: 'SUGGESTED', courses: [course('b', 'PRO192', ['PRF192'])], note: null },
  ],
  warnings: [],
  studyMethods: [],
});

const versions: RoadmapVersions = {
  activeKind: 'SYSTEM',
  system: roadmap('System plan', 'RULE_BASED'),
  ai: roadmap('AI plan', 'gemini-2.5-flash'),
  custom: null,
  customBasedOn: null,
};

function setup(viewKind: 'SYSTEM' | 'AI' | 'CUSTOM' = 'SYSTEM') {
  const props = {
    versions,
    isLoading: false,
    isError: false,
    onRetry: vi.fn(),
    viewKind,
    onViewKind: vi.fn(),
    generatingKind: null,
    isSelecting: false,
    onUseVersion: vi.fn(),
    isSavingCustom: false,
    onSaveCustom: vi.fn().mockResolvedValue(undefined),
  };
  render(<RoadmapVersionWorkspace {...props} />);
  return props;
}

describe('RoadmapVersionWorkspace', () => {
  it('marks the version in use and offers to switch to another one', async () => {
    const props = setup('AI');

    expect(screen.getByText('AI plan summary')).toBeInTheDocument();
    expect(screen.getByText('Improved by gemini-2.5-flash')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Use this version' }));
    expect(props.onUseVersion).toHaveBeenCalledWith('AI');

    await userEvent.click(screen.getByRole('tab', { name: /System/ }));
    expect(props.onViewKind).toHaveBeenCalledWith('SYSTEM');
  });

  it('shows the in-use tag instead of the switch button on the active version', () => {
    setup('SYSTEM');

    expect(screen.getByText('In use')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Use this version' })).not.toBeInTheDocument();
  });

  it('explains how to get a version that does not exist yet', () => {
    setup('CUSTOM');

    expect(screen.getByText('No custom roadmap yet')).toBeInTheDocument();
  });

  it('customizes a version, warns about prerequisite order and saves the arrangement', async () => {
    const props = setup('SYSTEM');

    await userEvent.click(screen.getByRole('button', { name: /Customize/ }));
    await userEvent.selectOptions(screen.getByLabelText('Move PRO192 to term'), 'SP2027');

    const spring = screen.getByRole('region', { name: 'SP2027 courses' });
    expect(within(spring).getByText('PRO192')).toBeInTheDocument();
    expect(within(spring).getByText(/Needs PRF192 finished in an earlier term/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Save & use custom roadmap' }));
    expect(props.onSaveCustom).toHaveBeenCalledWith('SYSTEM', [
      { semesterCode: 'SP2027', courseIds: ['a', 'b'] },
    ]);
  });
});
