import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AdvisingRequest } from '@/modules/advising/types/advising';
import { BookingTicketTable } from './BookingTicketTable';

const makeRequest = (id: string, overrides: Partial<AdvisingRequest>): AdvisingRequest => ({
  id,
  studentId: 'stu-1',
  studentName: 'Nguyen Van A',
  studentCode: 'SE190001',
  advisorId: 'adv-1',
  advisorName: 'Do Van Mai',
  studyPlanId: null,
  requestType: 'PLAN_REVIEW',
  title: `Ticket ${id}`,
  description: `Details for ${id}`,
  status: 'PENDING',
  resolvedAt: null,
  resolutionSummary: null,
  createdAt: '2026-12-01T08:00:00',
  updatedAt: '2026-12-02T09:00:00',
  ...overrides,
});

describe('BookingTicketTable', () => {
  const fixtures = [
    makeRequest('1', { title: 'Capstone electives', requestType: 'COURSE_SELECTION', status: 'PENDING' }),
    makeRequest('2', { title: 'Semester study plan', requestType: 'PLAN_REVIEW', status: 'IN_PROGRESS', advisorName: 'Tran Thi B' }),
    makeRequest('3', { title: 'Graduation audit', requestType: 'GRADUATION_CHECK', status: 'RESOLVED' }),
  ];

  it('renders requests as a table and filters by status, type, and search keyword', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();

    render(
      <BookingTicketTable
        requests={fixtures}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onOpen={onOpen}
      />,
    );

    expect(screen.getByRole('columnheader', { name: /title/i })).toBeInTheDocument();
    expect(screen.getByText('Capstone electives')).toBeInTheDocument();
    expect(screen.getByText('Semester study plan')).toBeInTheDocument();
    expect(screen.getByText('Graduation audit')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /In progress \(1\)/i }));
    expect(screen.getByText('Semester study plan')).toBeInTheDocument();
    expect(screen.queryByText('Capstone electives')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /All \(3\)/i }));
    await user.selectOptions(screen.getByLabelText('Filter requests by type'), 'GRADUATION_CHECK');
    expect(screen.getByText('Graduation audit')).toBeInTheDocument();
    expect(screen.queryByText('Semester study plan')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filter requests by type'), '');
    await user.type(screen.getByLabelText('Search advising requests'), 'Tran Thi B');
    expect(screen.getByText('Semester study plan')).toBeInTheDocument();
    expect(screen.queryByText('Graduation audit')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'View' }));
    expect(onOpen).toHaveBeenCalledWith('2');
  });
});
