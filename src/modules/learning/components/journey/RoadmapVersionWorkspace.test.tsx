import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { RoadmapCourse, RoadmapVersions, StudyRoadmap } from '../../../ai/types/ai-student';
import { RoadmapVersionWorkspace } from './RoadmapVersionWorkspace';

// The board reads the curriculum workspace (many queries); this test is about the version controls.
vi.mock('../../../ai/components/RoadmapJourneyBoard', () => ({
  RoadmapJourneyBoard: ({ leading, trailing, overview }: Record<string, ReactNode>) => (
    <div>
      {leading}
      {trailing}
      {overview}
    </div>
  ),
}));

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
  it('turns a journey on with the use switch and moves between System and AI', async () => {
    const props = setup('AI');

    expect(screen.getByText('AI · gemini-2.5-flash')).toBeInTheDocument();
    const toggle = screen.getByRole('switch', { name: 'Use this journey' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(toggle);
    expect(props.onUseVersion).toHaveBeenCalledWith('AI');

    await userEvent.click(screen.getByRole('tab', { name: /System/ }));
    expect(props.onViewKind).toHaveBeenCalledWith('SYSTEM');
  });

  it('turning off the journey in use switches to the other one', async () => {
    const props = setup('SYSTEM');

    const toggle = screen.getByRole('switch', { name: 'Use this journey' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByText('In use')).not.toBeInTheDocument();
    await userEvent.click(toggle);
    expect(props.onUseVersion).toHaveBeenCalledWith('AI');
  });

  it('has no separate Custom tab', () => {
    setup('SYSTEM');

    expect(screen.queryByRole('tab', { name: /Custom/ })).not.toBeInTheDocument();
  });

  it('shows the custom edit inside the tab it was edited from', () => {
    render(
      <RoadmapVersionWorkspace
        versions={{
          ...versions,
          activeKind: 'CUSTOM',
          custom: { ...roadmap('Mine', 'CUSTOM'), generatedAt: '2026-11-29T10:00:00' },
          customBasedOn: 'SYSTEM',
        }}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        viewKind="CUSTOM"
        onViewKind={vi.fn()}
        generatingKind={null}
        isSelecting={false}
        onUseVersion={vi.fn()}
        isSavingCustom={false}
        onSaveCustom={vi.fn()}
      />,
    );

    expect(screen.getByRole('tab', { name: 'System' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Your edit of system')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Use this journey' })).toHaveAttribute('aria-checked', 'true');
  });

  it('customizes a version, shows live stats, edits target GPA, and saves the arrangement', async () => {
    const props = setup('SYSTEM');

    await userEvent.click(screen.getByRole('button', { name: /Customize/ }));
    expect(screen.getByTestId('roadmap-goal-check')).toBeInTheDocument();
    expect(screen.getByText('Customizing plan')).toBeInTheDocument();

    const courseGpaInput = screen.getByLabelText('Target GPA for PRO192');
    await userEvent.clear(courseGpaInput);
    await userEvent.type(courseGpaInput, '9.2');
    expect(screen.getByText('Target 9.20')).toBeInTheDocument();
    expect(screen.getByText(/Projected GPA:/)).toHaveTextContent('Projected GPA: 9.20');

    await userEvent.selectOptions(screen.getByLabelText('Move PRO192 to term'), 'SP2027');

    const spring = screen.getByRole('region', { name: 'SP2027 courses' });
    expect(within(spring).getByText('PRO192')).toBeInTheDocument();
    expect(within(spring).getByText('GPA 9.20')).toBeInTheDocument();
    expect(within(spring).getByText(/Needs PRF192 finished in an earlier term/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Save & use custom roadmap' }));
    expect(props.onSaveCustom).toHaveBeenCalledWith(
      'SYSTEM',
      [{ semesterCode: 'SP2027', courseIds: ['a', 'b'] }],
      9.2,
      { b: 9.2 },
    );
  });
});
