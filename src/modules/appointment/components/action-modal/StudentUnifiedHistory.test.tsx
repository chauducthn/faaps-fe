import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AdvisingRequest } from '../../../advising/types/advising';
import type { AdvisorAppointment } from '../../types/appointment';
import { StudentUnifiedHistory } from './StudentUnifiedHistory';

const MOCK_APPOINTMENT: AdvisorAppointment = {
  id: 'appt-1',
  studentId: 'stu-1',
  studentName: 'Pham Minh Nhat',
  studentCode: 'SE180001',
  startTime: '2026-12-02T09:00:00',
  endTime: '2026-12-02T10:00:00',
  reason: 'Need help planning capstone semester',
  status: 'AWAITING_REPORT',
  decisionNote: 'Advisor rejected earlier slot',
  consultationSummary: 'Agreed on 4 core electives',
  createdAt: '2026-12-01T08:00:00',
  consultationMode: 'CHAT',
  location: null,
  meetingLink: null,
};

const MOCK_REQUEST: AdvisingRequest = {
  id: 'req-1',
  studentId: 'stu-1',
  studentName: 'Pham Minh Nhat',
  studentCode: 'SE180001',
  advisorId: 'adv-1',
  advisorName: 'Dr. Nguyen',
  studyPlanId: null,
  requestType: 'PLAN_REVIEW',
  title: 'Review Fall 2026 study plan',
  description: 'Please confirm if SWP391 prerequisites are satisfied.',
  status: 'RESOLVED',
  resolvedAt: '2026-12-01T12:00:00',
  resolutionSummary: 'All prerequisites are satisfied.',
  createdAt: '2026-11-30T08:00:00',
  updatedAt: '2026-12-01T12:00:00',
};

describe('StudentUnifiedHistory', () => {
  it('shows only the advising request message in the table details column', () => {
    render(
      <StudentUnifiedHistory
        appointments={[MOCK_APPOINTMENT]}
        requests={[MOCK_REQUEST]}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByText('Need help planning capstone semester')).toBeInTheDocument();
    expect(screen.getByText('Review Fall 2026 study plan')).toBeInTheDocument();

    expect(screen.queryByText('Advisor rejected earlier slot')).not.toBeInTheDocument();
    expect(screen.queryByText('Agreed on 4 core electives')).not.toBeInTheDocument();
    expect(screen.queryByText('Please confirm if SWP391 prerequisites are satisfied.')).not.toBeInTheDocument();
  });

  it('renders uniform fixed-width tags for Channel and Status columns', () => {
    render(
      <StudentUnifiedHistory
        appointments={[MOCK_APPOINTMENT]}
        requests={[MOCK_REQUEST]}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
      />,
    );

    const chatTag = screen.getByTitle('CHAT');
    const planTag = screen.getByTitle('PLAN_REVIEW');
    expect(chatTag).toHaveClass('h-6', 'w-[100px]', 'justify-center');
    expect(planTag).toHaveClass('h-6', 'w-[100px]', 'justify-center');

    const awaitingBadge = screen.getByText('Awaiting report');
    const resolvedBadge = screen.getByText('Resolved');
    expect(awaitingBadge).toHaveClass('h-6', 'w-[116px]', 'justify-center');
    expect(resolvedBadge).toHaveClass('h-6', 'w-[116px]', 'justify-center');
  });

  it('opens appointment history details on row click and returns via back button', async () => {
    render(
      <StudentUnifiedHistory
        appointments={[MOCK_APPOINTMENT]}
        requests={[]}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByText('Need help planning capstone semester'));

    expect(screen.getByText('Advising request message')).toBeInTheDocument();
    expect(screen.getByText('Advisor rejected earlier slot')).toBeInTheDocument();
    expect(screen.getByText('Agreed on 4 core electives')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /back to history/i }));

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.queryByText('Advisor rejected earlier slot')).not.toBeInTheDocument();
  });

  it('opens request history details on row click or Enter key', async () => {
    render(
      <StudentUnifiedHistory
        appointments={[]}
        requests={[MOCK_REQUEST]}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
      />,
    );

    const row = screen.getByText('Review Fall 2026 study plan').closest('tr');
    expect(row).not.toBeNull();
    row?.focus();
    await userEvent.keyboard('{Enter}');

    expect(screen.getByText('Please confirm if SWP391 prerequisites are satisfied.')).toBeInTheDocument();
    expect(screen.getByText('All prerequisites are satisfied.')).toBeInTheDocument();
    expect(screen.getByText('Dr. Nguyen')).toBeInTheDocument();
  });
});
