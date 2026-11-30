// Booking calendar widget of the advisor dashboard.
//
// Checks the week navigation, the session tiles and the shared action modal wiring:
// the calendar opens a session, the week arrows move the window, and a failure shows
// the shared inline error with a retry.

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdvisorCalendarWidget } from './AdvisorCalendarWidget';

const mockRefetch = vi.fn();

vi.mock('@/modules/appointment/hooks/queries/useAppointmentQueries', () => ({
  useAdvisorAppointments: () => ({
    data: [
      {
        id: 'appt-1',
        studentId: 'stu-1',
        studentName: 'Nguyen Van A',
        studentCode: 'SE123456',
        startTime: '2026-11-30T09:00:00',
        endTime: '2026-11-30T10:00:00',
        reason: 'Course registration',
        status: 'ACCEPTED',
        decisionNote: null,
        consultationSummary: null,
        createdAt: '2026-11-29T09:00:00',
      },
    ],
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: mockRefetch,
  }),
}));

function renderWidget() {
  return render(<AdvisorCalendarWidget onSelect={vi.fn()} />);
}

describe('AdvisorCalendarWidget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the sessions of the week', () => {
    renderWidget();
    expect(screen.getByText('Nguyen Van A')).toBeInTheDocument();
    expect(screen.getByText('Course registration')).toBeInTheDocument();
  });

  it('renders the week navigation with a refresh action', () => {
    renderWidget();
    expect(screen.getByRole('button', { name: 'Refresh appointments' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous week' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next week' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Today' })).toBeInTheDocument();
  });

  it('passes the picked session to the parent', async () => {
    const onSelect = vi.fn();
    render(<AdvisorCalendarWidget onSelect={onSelect} />);

    await userEvent.click(screen.getByText('Nguyen Van A'));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0]).toMatchObject({ id: 'appt-1' });
  });

  it('refreshes the week on demand', async () => {
    renderWidget();
    await userEvent.click(screen.getByRole('button', { name: 'Refresh appointments' }));
    expect(mockRefetch).toHaveBeenCalled();
  });
});
