import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdvisingV2Analytics } from './AdvisingV2Analytics';

vi.mock('../../services/advisingAnalyticsService', () => ({
  advisingAnalyticsService: {
    activity: vi.fn().mockResolvedValue({
      totalSessions: 12,
      completedSessions: 10,
      distinctStudents: 8,
      averageStudentRating: 4.6,
      noShowRate: 8.3,
      rejectExpireRate: 5.0,
      averageConfirmHours: 2.4,
      onTimeReportRate: 90.0,
      statusCounts: { COMPLETED: 10, NO_SHOW: 1 },
      modeCounts: { MEET: 7, CHAT: 3, OFFLINE: 2 },
    }),
    outcomes: vi.fn().mockResolvedValue([
      {
        studentId: 's1',
        studentName: 'Nguyen Van A',
        studentCode: 'SE180001',
        semesterId: 'sem1',
        sessionCount: 2,
        semesterGpa: 6.2,
        nextSemesterGpa: 7.4,
        academicStanding: 'PROBATION',
        nextAcademicStanding: 'GOOD',
        failedCoursesDelta: -2,
        warningsDelta: -1,
        outcomeLabel: 'IMPROVED',
      },
      {
        studentId: 's2',
        studentName: 'Tran Thi B',
        studentCode: 'SE180002',
        semesterId: 'sem1',
        sessionCount: 1,
        semesterGpa: 7.5,
        nextSemesterGpa: 6.8,
        academicStanding: 'GOOD',
        nextAcademicStanding: 'GOOD',
        failedCoursesDelta: 1,
        warningsDelta: 0,
        outcomeLabel: 'DECLINED',
      },
    ]),
    timeline: vi.fn().mockResolvedValue({ semesters: [] }),
  },
}));

describe('AdvisingV2Analytics', () => {
  it('renders KPIs and filters student outcomes by label', async () => {
    const user = userEvent.setup();
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <AdvisingV2Analytics semesterId="sem1" />
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Nguyen Van A')).toBeInTheDocument();
    expect(screen.getByText('Tran Thi B')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filter student outcomes'), 'IMPROVED');
    expect(screen.getByText('Nguyen Van A')).toBeInTheDocument();
    expect(screen.queryByText('Tran Thi B')).not.toBeInTheDocument();
  });
});
