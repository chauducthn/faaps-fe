import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { RoadmapCourse, RoadmapSemester, StudyRoadmap } from '../../../ai/types/ai-student';
import { SendStudyPlanModal, selectPlannedTerms } from './SendStudyPlanModal';
import { appendPrompt, MAX_ADVISOR_COMMENT_LENGTH } from './AdvisorCommentField';

const { submitRoadmapPlan } = vi.hoisted(() => ({ submitRoadmapPlan: vi.fn() }));
vi.mock('../../../academic/services/studentAcademicService', () => ({
  studentAcademicService: { submitRoadmapPlan },
}));

const course = (code: string, extra: Partial<RoadmapCourse> = {}): RoadmapCourse => ({
  courseId: `id-${code}`, courseCode: code, courseName: `${code} name`, credits: 3, categoryName: null,
  isMandatory: true, priority: 'MEDIUM', status: 'PLANNED', reason: null, prerequisites: [], ...extra,
} as RoadmapCourse);

const term = (code: string | null, status: string, courses: RoadmapCourse[]): RoadmapSemester => ({
  semesterNumber: 1, semesterCode: code, title: `Title ${code}`, status,
  totalCredits: courses.reduce((s, c) => s + c.credits, 0), courses, note: null,
} as RoadmapSemester);

const roadmap = {
  semesters: [
    term('SU25', 'COMPLETED', [course('OLD101')]),
    term('FA25', 'PLANNED', [course('PRF192'), course('MAE101', { retake: true })]),
    term('SP26', 'SUGGESTED', [course('ELE201', { isMandatory: false })]),
    term(null, 'PLANNED', [course('TBD100')]),
  ],
} as unknown as StudyRoadmap;

function renderModal(map: StudyRoadmap | null = roadmap) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SendStudyPlanModal open onClose={vi.fn()} roadmap={map} plans={[]} />
    </QueryClientProvider>,
  );
}

describe('selectPlannedTerms', () => {
  it('keeps only dated upcoming terms with courses', () => {
    expect(selectPlannedTerms(roadmap).map((t) => t.semesterCode)).toEqual(['FA25', 'SP26']);
  });

  it('falls back to every dated term when nothing is upcoming, and to none without a roadmap', () => {
    const done = { semesters: [term('SU25', 'COMPLETED', [course('OLD101')])] } as unknown as StudyRoadmap;
    expect(selectPlannedTerms(done)).toHaveLength(1);
    expect(selectPlannedTerms(null)).toEqual([]);
  });
});

describe('appendPrompt', () => {
  it('adds a prompt on a new line once, and never past the limit', () => {
    expect(appendPrompt('', 'Q1')).toBe('Q1');
    expect(appendPrompt('Hi  ', 'Q1')).toBe('Hi\nQ1');
    expect(appendPrompt('Hi\nQ1', 'Q1')).toBe('Hi\nQ1');
    expect(appendPrompt('x'.repeat(MAX_ADVISOR_COMMENT_LENGTH), 'Q1')).toHaveLength(MAX_ADVISOR_COMMENT_LENGTH);
  });
});

describe('SendStudyPlanModal', () => {
  it('summarizes the plan and groups the course table by semester', () => {
    renderModal();
    const summary = screen.getByRole('region', { name: 'Plan summary' });
    expect(within(summary).getByText('FA25 → SP26')).toBeInTheDocument();
    expect(within(summary).getByText('Previously failed')).toBeInTheDocument();

    const table = screen.getByRole('region', { name: 'Planned courses' });
    expect(within(table).getByText('Title FA25')).toBeInTheDocument();
    expect(within(table).getByText('Retake')).toBeInTheDocument();
    expect(within(table).getByText('Elective')).toBeInTheDocument();
    expect(within(table).queryByText('OLD101')).not.toBeInTheDocument();
  });

  it('filters the table to one semester', async () => {
    renderModal();
    const table = screen.getByRole('region', { name: 'Planned courses' });
    await userEvent.click(within(table).getByRole('tab', { name: 'SP26' }));
    expect(within(table).getByText('ELE201')).toBeInTheDocument();
    expect(within(table).queryByText('PRF192')).not.toBeInTheDocument();
    expect(within(table).getByText('1 course · 3 credits')).toBeInTheDocument();
  });

  it('sends the planned terms with the trimmed comment', async () => {
    submitRoadmapPlan.mockResolvedValue({});
    renderModal();
    await userEvent.click(screen.getByRole('button', { name: /is this credit load manageable/i }));
    await userEvent.type(screen.getByRole('textbox', { name: /comment for advisor/i }), '  ');
    await userEvent.click(screen.getByRole('button', { name: 'Send to advisor' }));

    await waitFor(() => expect(submitRoadmapPlan).toHaveBeenCalledTimes(1));
    expect(submitRoadmapPlan).toHaveBeenCalledWith({
      planType: 'REGULAR',
      terms: [
        { semesterCode: 'FA25', courseIds: ['id-PRF192', 'id-MAE101'] },
        { semesterCode: 'SP26', courseIds: ['id-ELE201'] },
      ],
      comment: 'Is this credit load manageable for me?',
    });
  });

  it('disables sending when there is no plan', () => {
    renderModal(null);
    expect(screen.getByRole('button', { name: 'Send to advisor' })).toBeDisabled();
    expect(screen.getByText(/generate or customize a roadmap/i)).toBeInTheDocument();
  });
});
