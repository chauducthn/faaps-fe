import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AdvisorOutreach from './AdvisorOutreach';
import type { AtRiskStudent } from '../types/at-risk';

const api = vi.hoisted(() => ({
  semesters: vi.fn(),
  atRiskStudents: vi.fn(),
  signals: vi.fn(),
  acknowledge: vi.fn(),
  draftEmail: vi.fn(),
}));
const copilot = vi.hoisted(() => ({ createProactiveAppointment: vi.fn(), sendEmailAdvising: vi.fn() }));

vi.mock('../services/advisorOutreachApi', () => ({ advisorOutreachApi: api }));
vi.mock('../services/advisorCopilotApi', () => ({ advisorCopilotApi: copilot }));

const absent: AtRiskStudent = {
  id: 's1', studentCode: 'SE189999', fullName: 'Absent Student', majorCode: 'SE', majorName: 'SE',
  currentSemester: 6, currentGpa: 6.4, riskLevel: 'HIGH', reasons: ['HIGH_ABSENCE'],
  reasonDetails: 'Absent 6/20 sessions (30.00%)', totalCreditsEarned: 90, detectedAt: null,
  lastContactAt: null, lastContactType: null, contactCount: 0,
};
const lowGpa: AtRiskStudent = {
  ...absent, id: 's2', studentCode: 'SE180001', fullName: 'Low Gpa Student', riskLevel: 'MEDIUM',
  reasons: ['LOW_GPA'], reasonDetails: 'GPA 4.80 < 5.00', lastContactAt: new Date().toISOString(), contactCount: 1,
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

describe('AdvisorOutreach', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.semesters.mockResolvedValue([
      { id: 'fa26', code: 'FA2026', name: 'Fall 2026', startDate: '2026-09-01', endDate: '2026-12-31', current: true, attendanceRows: 2, gradeRows: 0 },
    ]);
    api.atRiskStudents.mockResolvedValue({ data: [absent, lowGpa], total: 2 });
    api.signals.mockResolvedValue({
      studentId: 's1',
      student: { fullName: 'Absent Student', email: 'a@fpt.edu.vn', studentCode: 'SE189999', currentGpa: 6.4, academicStatus: 'ACTIVE' },
      attendance: [{ courseCode: 'SWP391', courseName: 'Project', semesterCode: 'FA2026', absentSessions: 6, totalSessions: 20, absentRate: 30, result: 'FAIL' }],
      lowGrades: [],
      gpaHistory: [],
      contacts: [],
    });
    copilot.createProactiveAppointment.mockResolvedValue({ sessionId: 'x', studentId: 's1', sessionType: 'VIRTUAL', status: 'SCHEDULED', scheduledAt: null });
  });

  it('loads the semester with attendance data and shows why the first student was flagged', async () => {
    renderPage();
    await waitFor(() => expect(api.atRiskStudents).toHaveBeenCalledWith(expect.objectContaining({ semesterId: 'fa26' })));
    expect(await screen.findByText('SWP391')).toBeInTheDocument();
    expect(screen.getByText('6/20 absent')).toBeInTheDocument();
    expect(api.signals).toHaveBeenCalledWith('s1', 'fa26');
  });

  it('filters to students not contacted in the last 30 days', async () => {
    renderPage();
    const list = await screen.findByRole('list', { name: 'Flagged students' });
    expect(list.querySelectorAll('li')).toHaveLength(2);
    await userEvent.click(screen.getByRole('tab', { name: 'Not contacted' }));
    expect(screen.getByRole('list', { name: 'Flagged students' }).querySelectorAll('li')).toHaveLength(1);
    expect(screen.queryByText('Low Gpa Student')).not.toBeInTheDocument();
  });

  it('schedules an online meeting with an agenda built from the warning', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /schedule meeting/i }));
    expect((await screen.findByLabelText<HTMLTextAreaElement>('Agenda')).value).toContain('attendance');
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
