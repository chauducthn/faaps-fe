import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AdvisorOutreach from './AdvisorOutreach';
import type { AdviseeStudent } from '../types/advising';
import type { AdviseeStudentParams } from '../services/advisorService';

const svc = vi.hoisted(() => ({
  getAdviseeStudents: vi.fn(),
  getStudentDetail: vi.fn(),
}));
const copilot = vi.hoisted(() => ({ createProactiveAppointment: vi.fn(), sendEmailAdvising: vi.fn() }));

vi.mock('../services/advisorService', () => ({ advisorService: svc }));
vi.mock('../services/advisorCopilotApi', () => ({ advisorCopilotApi: copilot }));

const activeStudent: AdviseeStudent = {
  id: 's1', studentCode: 'SE189999', fullName: 'Nguyen Minh Anh', email: 'anh@fpt.edu.vn',
  majorCode: 'SE', majorName: 'Software Engineering', curriculumVersion: 'K18',
  currentSemester: 6, currentGpa: 8.2, totalCreditsEarned: 96, academicStatus: 'ACTIVE',
  enrollmentSemesterCode: 'FA2022', assignedDate: '2026-09-01', groupName: 'SE-K18', isPrimary: true,
};
const probationStudent: AdviseeStudent = {
  ...activeStudent, id: 's2', studentCode: 'AI190001', fullName: 'Tran Van Binh',
  email: 'binh@fpt.edu.vn', majorCode: 'AI', majorName: 'Artificial Intelligence',
  curriculumVersion: 'K19', currentSemester: 4, currentGpa: 4.5, academicStatus: 'PROBATION',
};

function renderPage() {
  return render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <AdvisorOutreach />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

describe('AdvisorOutreach (Student Management table)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    svc.getAdviseeStudents.mockImplementation(async (params?: AdviseeStudentParams) => {
      const all = [activeStudent, probationStudent];
      const filtered = all.filter((s) => {
        if (params?.status && params.status !== 'ALL' && s.academicStatus !== params.status) return false;
        if (params?.major && s.majorCode !== params.major) return false;
        if (params?.cohort && s.curriculumVersion !== params.cohort) return false;
        if (params?.semester != null && s.currentSemester !== params.semester) return false;
        if (params?.minGpa != null && (s.currentGpa == null || s.currentGpa < params.minGpa)) return false;
        if (params?.maxGpa != null && (s.currentGpa == null || s.currentGpa >= params.maxGpa)) return false;
        if (params?.search) {
          const q = params.search.toLowerCase();
          if (!s.fullName?.toLowerCase().includes(q) && !s.studentCode.toLowerCase().includes(q)) return false;
        }
        return true;
      });
      const page = params?.page ?? 0;
      const size = params?.size ?? 10;
      return { items: filtered, page, size, totalElements: filtered.length, totalPages: 1 };
    });
    copilot.createProactiveAppointment.mockResolvedValue({
      sessionId: 'x', studentId: 's1', sessionType: 'VIRTUAL', status: 'SCHEDULED', scheduledAt: null,
    });
  });

  it('renders assigned students in a multi-column table with pagination controls', async () => {
    renderPage();
    expect(await screen.findByText('Nguyen Minh Anh')).toBeInTheDocument();
    expect(screen.getByText('SE189999')).toBeInTheDocument();
    expect(screen.getByText('Tran Van Binh')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /student id/i })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /gpa/i })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /status/i })).toBeInTheDocument();
    expect(screen.getByText(/1–2 of 2/i)).toBeInTheDocument();
  });

  it('filters assigned students by academic status tab', async () => {
    renderPage();
    await screen.findByText('Nguyen Minh Anh');
    await userEvent.click(screen.getByRole('tab', { name: 'Probation' }));
    await waitFor(() =>
      expect(svc.getAdviseeStudents).toHaveBeenCalledWith(expect.objectContaining({ status: 'PROBATION', page: 0 })),
    );
    expect(screen.getByText('Tran Van Binh')).toBeInTheDocument();
    expect(screen.queryByText('Nguyen Minh Anh')).not.toBeInTheDocument();
  });

  it('filters by major, semester, GPA band, and resets all filters cleanly', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Nguyen Minh Anh');

    await user.selectOptions(screen.getByLabelText('Filter by major'), 'AI');
    await waitFor(() =>
      expect(svc.getAdviseeStudents).toHaveBeenCalledWith(expect.objectContaining({ major: 'AI', page: 0 })),
    );
    expect(screen.getByText('Tran Van Binh')).toBeInTheDocument();
    expect(screen.queryByText('Nguyen Minh Anh')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filter by GPA'), 'AT_RISK');
    await waitFor(() =>
      expect(svc.getAdviseeStudents).toHaveBeenCalledWith(expect.objectContaining({ major: 'AI', maxGpa: 5, page: 0 })),
    );

    await user.click(screen.getByRole('button', { name: /Reset/i }));
    await waitFor(() => {
      expect(screen.getByText('Nguyen Minh Anh')).toBeInTheDocument();
      expect(screen.getByText('Tran Van Binh')).toBeInTheDocument();
    });
  });

  it('schedules a proactive meeting from the row action button', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /schedule meeting with nguyen minh anh/i }));
    await userEvent.type(screen.getByLabelText('Meeting link'), 'https://meet.google.com/abc');
    const buttons = screen.getAllByRole('button', { name: /schedule meeting/i });
    await userEvent.click(buttons[buttons.length - 1]);
    await waitFor(() =>
      expect(copilot.createProactiveAppointment).toHaveBeenCalledWith(
        expect.objectContaining({ studentId: 's1', sessionType: 'VIRTUAL', meetingLink: 'https://meet.google.com/abc' }),
      ),
    );
  });
});
