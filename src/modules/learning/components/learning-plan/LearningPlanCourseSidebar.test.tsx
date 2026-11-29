import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CoursePlan, CurriculumCourse } from '../../../academic/services/studentAcademicService';
import { LearningPlanCourseSidebar } from './LearningPlanCourseSidebar';

const course = (code: string, name: string, semesterNumber: number): CurriculumCourse => ({
  courseId: code, code, name, credits: 3, semesterNumber, mandatory: true, groupName: null,
});

const options = [course('PRO192', 'Object-Oriented Programming', 2), course('PRF192', 'Programming Fundamentals', 1), course('TRS601', 'Preparation English', -1)];
const plans = [
  {
    header: { id: 'p', courseId: 'PRF192', courseCode: 'PRF192', courseName: '', learningGoal: null, version: 1, createdAt: '' },
    tasks: [
      { id: 't1', title: 'A', description: null, dueDate: null, resourceUrl: null, sortOrder: 0, completed: true, completedAt: null },
      { id: 't2', title: 'B', description: null, dueDate: null, resourceUrl: null, sortOrder: 1, completed: false, completedAt: null },
    ],
  },
] as CoursePlan[];

const renderList = (onSelect = vi.fn()) =>
  render(
    <LearningPlanCourseSidebar
      options={options}
      plans={plans}
      selectedCourseId="PRF192"
      isLoading={false}
      isError={false}
      onSelect={onSelect}
      onRetry={vi.fn()}
    />,
  );

describe('LearningPlanCourseSidebar', () => {
  it('groups courses by semester, prep terms first, and shows task progress', () => {
    renderList();
    const groups = screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'));
    expect(groups).toEqual(['Prep 1', 'Sem 1', 'Sem 2']);
    expect(screen.getByText('1/3 planned')).toBeInTheDocument();
    const sem1 = screen.getByRole('group', { name: 'Sem 1' });
    expect(within(sem1).getByText('1/2')).toBeInTheDocument();
    expect(within(sem1).getByRole('button', { name: /PRF192/ })).toHaveAttribute('aria-current', 'true');
  });

  it('filters by code or name and selects a course', () => {
    const onSelect = vi.fn();
    renderList(onSelect);
    fireEvent.change(screen.getByLabelText('Search courses'), { target: { value: 'object' } });
    expect(screen.getAllByRole('group')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /PRO192/ }));
    expect(onSelect).toHaveBeenCalledWith('PRO192');
  });

  it('slides the list to the selected course when it is out of view', () => {
    const scrollTo = vi.fn();
    const original = HTMLElement.prototype.scrollTo;
    HTMLElement.prototype.scrollTo = scrollTo as unknown as typeof HTMLElement.prototype.scrollTo;
    const rect = (top: number, height: number) => ({ top, bottom: top + height, height, left: 0, right: 0, width: 0, x: 0, y: top, toJSON: () => ({}) });
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      // The selected course sits far below the visible part of the list.
      return (this.dataset.courseId === 'PRO192' ? rect(900, 48) : rect(0, 400)) as DOMRect;
    });
    try {
      render(
        <LearningPlanCourseSidebar
          options={options}
          plans={plans}
          selectedCourseId="PRO192"
          isLoading={false}
          isError={false}
          onSelect={vi.fn()}
          onRetry={vi.fn()}
        />,
      );
      expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'smooth' }));
      expect(scrollTo.mock.calls[0][0].top).toBeGreaterThan(0);
    } finally {
      spy.mockRestore();
      HTMLElement.prototype.scrollTo = original;
    }
  });
});
