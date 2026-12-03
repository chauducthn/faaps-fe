import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdvisorStudyPlans from './AdvisorStudyPlans';
import { advisorStudyPlanService } from '../services/advisorStudyPlanService';
import { advisorService } from '../services/advisorService';
import { academicLookupService } from '../services/academicLookupService';

vi.mock('../services/advisorStudyPlanService', () => ({
  advisorStudyPlanService: {
    list: vi.fn(),
    getCounts: vi.fn(),
    detail: vi.fn(),
    decide: vi.fn(),
  },
}));

vi.mock('../services/advisorService', () => ({
  advisorService: {
    getStudentDetail: vi.fn(),
  },
}));

vi.mock('../services/academicLookupService', () => ({
  academicLookupService: {
    getCourses: vi.fn(),
  },
}));

const planItems = [
  {
    id: 'plan-1',
    studentId: 'stu-1',
    studentCode: 'SE182965',
    studentName: 'Pham Minh Nhat',
    semesterId: 'sem-1',
    semesterCode: 'SP2027',
    version: 1,
    status: 'SUBMITTED',
    planType: 'REGULAR',
    totalCredits: 6,
    submittedAt: '2026-12-03T09:00:00',
    reviewedAt: null,
  },
  {
    id: 'plan-2',
    studentId: 'stu-2',
    studentCode: 'SE183001',
    studentName: 'Le Minh Tri',
    semesterId: 'sem-1',
    semesterCode: 'SP2027',
    version: 2,
    status: 'SUBMITTED',
    planType: 'CUSTOM',
    totalCredits: 9,
    submittedAt: '2026-12-03T10:30:00',
    reviewedAt: null,
  },
];

function makeDetail(id: string) {
  const item = planItems.find((p) => p.id === id) ?? planItems[0];
  return {
    studentId: item.studentId,
    studentCode: item.studentCode,
    studentName: item.studentName,
    plan: {
      header: {
        id: item.id,
        semesterId: item.semesterId,
        semesterCode: item.semesterCode,
        version: item.version,
        status: item.status,
        planType: item.planType,
        totalCredits: item.totalCredits,
        previousPlanId: null,
        submittedAt: item.submittedAt,
        reviewedByUserId: null,
        reviewedAt: null,
        reviewNotes: null,
        studentNotes: `Note from ${item.studentName}`,
        createdAt: item.submittedAt,
      },
      courses: [
        { id: `c-${id}`, code: 'SWD392', name: 'SW Architecture and Design', credits: 3, notes: 'SP2027' },
      ],
      issues: [],
    },
  };
}

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AdvisorStudyPlans />
    </QueryClientProvider>,
  );
}

describe('AdvisorStudyPlans 2-column workspace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(advisorStudyPlanService.list).mockResolvedValue({
      items: planItems,
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
    });
    vi.mocked(advisorStudyPlanService.getCounts).mockResolvedValue({
      total: 2,
      submitted: 2,
      approved: 0,
      needsRevision: 0,
      rejected: 0,
    });
    vi.mocked(advisorStudyPlanService.detail).mockImplementation(async (id) => makeDetail(id));
    vi.mocked(advisorService.getStudentDetail).mockResolvedValue({
      profile: {
        id: 'stu-1',
        studentCode: 'SE182965',
        fullName: 'Pham Minh Nhat',
        email: 'nhat@fpt.edu.vn',
        majorCode: 'SE',
        majorName: 'Software Engineering',
        cohortCode: 'K18',
        currentSemester: 5,
        currentGpa: 8.1,
        totalCreditsEarned: 90,
        status: 'ACTIVE',
      },
      transcript: [],
      progress: { earnedCredits: 90, requiredCredits: 145 },
    } as never);
    vi.mocked(academicLookupService.getCourses).mockResolvedValue([]);
    vi.mocked(advisorStudyPlanService.decide).mockResolvedValue(undefined as never);
  });

  it('auto-selects the first request in the left column and switches review info on click', async () => {
    const user = userEvent.setup();
    renderPage();

    const queue = await screen.findByLabelText('Study plan requests');
    const reviewPane = screen.getByLabelText('Study plan review info');

    await waitFor(() => {
      expect(within(reviewPane).getByText('Note from Pham Minh Nhat')).toBeInTheDocument();
    });

    await user.click(within(queue).getByRole('button', { name: /Le Minh Tri/i }));

    await waitFor(() => {
      expect(within(reviewPane).getByText('Note from Le Minh Tri')).toBeInTheDocument();
    });
  });

  it('filters requests via search and submits a review decision from the right pane', async () => {
    const user = userEvent.setup();
    renderPage();

    const reviewPane = await screen.findByLabelText('Study plan review info');
    await waitFor(() => {
      expect(within(reviewPane).getByText('Note from Pham Minh Nhat')).toBeInTheDocument();
    });

    await user.click(within(reviewPane).getByRole('radio', { name: /Needs revision/i }));
    await user.type(within(reviewPane).getByLabelText(/Feedback to student/i), 'Add prerequisite course first');
    await user.click(within(reviewPane).getByRole('button', { name: 'Confirm revision request' }));

    await waitFor(() => {
      expect(advisorStudyPlanService.decide).toHaveBeenCalledWith(
        'plan-1',
        'NEEDS_REVISION',
        'Add prerequisite course first',
      );
    });

    await user.type(screen.getByLabelText('Search study plans'), 'NO_MATCH_CODE');
    expect(await screen.findByText('No plans match your search.')).toBeInTheDocument();
    expect(within(reviewPane).getByText('No study plan selected')).toBeInTheDocument();
  });
});
