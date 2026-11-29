import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { useStudentLearningPlan } from './useStudentLearningPlan';

const course = (code: string) => ({
  courseId: `id-${code}`, code, name: code, credits: 3, semesterNumber: 1, mandatory: true, groupName: null,
});

vi.mock('./queries/useLearningPlanQueries', () => ({
  useCourseLearningPlans: () => ({ data: [], isLoading: false, isError: false }),
  usePlanCourseOptions: () => ({ data: [course('PRF192'), course('PRO192')], isLoading: false, isError: false }),
  useSaveCoursePlan: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useToggleLearningTask: () => ({ mutate: vi.fn(), isPending: false }),
}));

const at = (url: string) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>;
  };

describe('useStudentLearningPlan', () => {
  it('opens the course named in the address (from a Study Journey card)', () => {
    const { result } = renderHook(() => useStudentLearningPlan(), { wrapper: at('/student/learning-plan?course=pro192') });
    expect(result.current.selectedCourseId).toBe('id-PRO192');
  });

  it('starts on the first course and follows the student picking another', () => {
    const { result } = renderHook(() => useStudentLearningPlan(), { wrapper: at('/student/learning-plan') });
    expect(result.current.selectedCourseId).toBe('id-PRF192');
    act(() => result.current.openCourseByCode('PRO192'));
    expect(result.current.selectedCourseId).toBe('id-PRO192');
  });
});
