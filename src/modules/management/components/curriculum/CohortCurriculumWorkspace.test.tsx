import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CohortCurriculumWorkspace } from './CohortCurriculumWorkspace';
import type { CurriculumCourseItem, CurriculumItem } from '../../../academic/types/curriculum';
import type { CourseSummary } from '../../../academic/types/course';

const mocks = vi.hoisted(() => ({
  addCourses: vi.fn(),
  updateCourse: vi.fn(),
  removeCourse: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  toastInfo: vi.fn(),
}));

const sampleCurriculum: CurriculumItem = {
  id: 'cohort-1',
  majorId: 'major-1',
  majorCode: 'AI',
  majorName: 'Artificial Intelligence',
  version: 'K15',
  name: 'AI K15',
  effectiveFromSemesterId: 'sem-1',
  effectiveFromSemesterCode: 'FA2019',
  effectiveFromDate: null,
  effectiveToSemesterId: 'sem-2',
  effectiveToSemesterCode: 'FA2027',
  effectiveToDate: null,
  description: null,
  isCurrent: true,
  status: 'ACTIVE',
  courseCount: 2,
  totalCredits: 6,
  majorTotalCredits: 9,
  createdAt: '',
  updatedAt: '',
};

const initialCourses: CurriculumCourseItem[] = [
  {
    id: 'cc-1',
    curriculumId: 'cohort-1',
    courseId: 'c-1',
    courseCode: 'PRF192',
    courseName: 'Programming Fundamentals',
    credits: 3,
    courseStatus: 'ACTIVE',
    semesterNumber: 1,
    isMandatory: true,
    groupName: null,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'cc-2',
    curriculumId: 'cohort-1',
    courseId: 'c-2',
    courseCode: 'MAE101',
    courseName: 'Mathematics for Engineering',
    credits: 3,
    courseStatus: 'ACTIVE',
    semesterNumber: 1,
    isMandatory: true,
    groupName: null,
    createdAt: '',
    updatedAt: '',
  },
];

const poolCourses: CourseSummary[] = [
  {
    id: 'c-1',
    code: 'PRF192',
    name: 'Programming Fundamentals',
    credits: 3,
    categoryId: 'cat-1',
    categoryCode: 'CS',
    categoryName: 'Computer Science',
    status: 'ACTIVE',
    prerequisiteCount: 0,
    usedInCurriculumCount: 1,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'c-3',
    code: 'AIL302m',
    name: 'Machine Learning',
    credits: 3,
    categoryId: 'cat-1',
    categoryCode: 'AI',
    categoryName: 'AI',
    status: 'ACTIVE',
    prerequisiteCount: 0,
    usedInCurriculumCount: 0,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'c-4',
    code: 'DAP391m',
    name: 'AI Project',
    credits: 4,
    categoryId: 'cat-1',
    categoryCode: 'AI',
    categoryName: 'AI',
    status: 'ACTIVE',
    prerequisiteCount: 0,
    usedInCurriculumCount: 0,
    createdAt: '',
    updatedAt: '',
  },
];

vi.mock('sonner', () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
    info: mocks.toastInfo,
  },
}));

vi.mock('@/shared/hooks/useDebounce', () => ({ useDebounce: (v: string) => v }));

vi.mock('../../../academic/hooks/queries/useCurriculumsQuery', () => ({
  CURRICULUM_QUERY_KEYS: { all: ['admin', 'curriculums'] },
  useCurriculum: () => ({ data: sampleCurriculum, isLoading: false, isError: false }),
  useCurriculumCourses: () => ({ data: initialCourses, isLoading: false, isError: false }),
}));

vi.mock('../../../academic/hooks/queries/useCoursesQuery', () => ({
  useCoursesQuery: () => ({ data: { items: poolCourses }, isLoading: false }),
}));

vi.mock('../../services/curriculum.service', () => ({
  curriculumService: {
    addCourses: mocks.addCourses,
    updateCourse: mocks.updateCourse,
    removeCourse: mocks.removeCourse,
  },
}));

function renderWorkspace() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <CohortCurriculumWorkspace cohortId="cohort-1" onBackToCohorts={vi.fn()} />
    </QueryClientProvider>,
  );
}

describe('CohortCurriculumWorkspace draft editing, Reset, and Save', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.addCourses.mockResolvedValue([]);
    mocks.updateCourse.mockResolvedValue(initialCourses[0]);
    mocks.removeCourse.mockResolvedValue(undefined);
  });

  it('stages add, move, and remove locally without calling API until Save, and Reset reverts all edits', async () => {
    const user = userEvent.setup();
    renderWorkspace();

    const resetBtn = screen.getByRole('button', { name: /reset/i });
    const saveBtn = screen.getByRole('button', { name: /^save$/i });
    expect(resetBtn).toBeDisabled();
    expect(saveBtn).toBeDisabled();

    // Add AIL302m to Term 1
    const addButtons = screen.getAllByRole('button', { name: /^add$/i });
    await user.click(addButtons[0]);

    // Move PRF192 to Term 2
    await user.selectOptions(screen.getByLabelText('Move PRF192 to term'), '2');

    // Remove MAE101
    await user.click(screen.getByRole('button', { name: 'Remove MAE101' }));

    // No backend API calls should have been made yet
    expect(mocks.addCourses).not.toHaveBeenCalled();
    expect(mocks.updateCourse).not.toHaveBeenCalled();
    expect(mocks.removeCourse).not.toHaveBeenCalled();

    expect(screen.getByText('3 unsaved changes')).toBeInTheDocument();
    expect(resetBtn).toBeEnabled();
    expect(saveBtn).toBeEnabled();

    // Clicking Reset reverts everything
    await user.click(resetBtn);

    expect(screen.queryByText(/unsaved/i)).not.toBeInTheDocument();
    expect(resetBtn).toBeDisabled();
    expect(saveBtn).toBeDisabled();
    expect(screen.getByLabelText('Move MAE101 to term')).toBeInTheDocument();
    expect(screen.getByLabelText('Move PRF192 to term')).toHaveValue('1');
    expect(mocks.toastInfo).toHaveBeenCalledWith('Unsaved changes discarded');
  });

  it('persists removals, moves, then additions when Save is clicked', async () => {
    const user = userEvent.setup();
    const callOrder: string[] = [];
    mocks.removeCourse.mockImplementation(async () => {
      callOrder.push('remove');
    });
    mocks.updateCourse.mockImplementation(async () => {
      callOrder.push('move');
      return initialCourses[0];
    });
    mocks.addCourses.mockImplementation(async () => {
      callOrder.push('add');
      return [];
    });

    renderWorkspace();

    // Add AIL302m (3 credits)
    const addButtons = screen.getAllByRole('button', { name: /^add$/i });
    await user.click(addButtons[0]);

    // Move PRF192 to Term 3
    await user.selectOptions(screen.getByLabelText('Move PRF192 to term'), '3');

    // Remove MAE101
    await user.click(screen.getByRole('button', { name: 'Remove MAE101' }));

    await user.click(screen.getByRole('button', { name: /^save$/i }));

    await waitFor(() => {
      expect(callOrder).toEqual(['remove', 'move', 'add']);
    });
    expect(mocks.removeCourse).toHaveBeenCalledWith('cohort-1', 'c-2');
    expect(mocks.updateCourse).toHaveBeenCalledWith('cohort-1', 'c-1', {
      semesterNumber: 3,
      isMandatory: true,
      groupName: null,
    });
    expect(mocks.addCourses).toHaveBeenCalledWith('cohort-1', {
      courseIds: ['c-3'],
      semesterNumber: 1,
      isMandatory: true,
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith('Curriculum changes saved', {
      description: '1 added, 1 moved, 1 removed',
    });
  });

  it('blocks saving when draft credits exceed majorTotalCredits', async () => {
    const user = userEvent.setup();
    renderWorkspace();

    // Initial credits: 6 / 9. Add DAP391m (4 credits) -> 10 / 9
    const addButtons = screen.getAllByRole('button', { name: /^add$/i });
    await user.click(addButtons[1]);

    expect(screen.getByText('10 / 9')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^save$/i }));

    expect(mocks.toastError).toHaveBeenCalledWith(
      'Total course credits (10) cannot exceed major credit limit (9).',
    );
    expect(mocks.addCourses).not.toHaveBeenCalled();
  });
});
