import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { AdvisorMonthOverview } from './AdvisorMonthOverview';

const future = (hours: number) => new Date(Date.now() + hours * 3600_000).toISOString();

const makeAppt = (id: string, status: AdvisorAppointment['status'], offsetHours: number): AdvisorAppointment => ({
  id,
  studentId: `stu-${id}`,
  studentName: `Student ${id}`,
  studentCode: `SE${id}`,
  startTime: future(offsetHours),
  endTime: future(offsetHours + 1),
  reason: 'Discuss plan',
  status,
  decisionNote: null,
  consultationSummary: null,
  createdAt: future(-24),
  consultationMode: 'CHAT',
});

describe('AdvisorMonthOverview', () => {
  it('renders monthly stat tiles and toggles status filter on click', async () => {
    const user = userEvent.setup();
    const onStatusFilter = vi.fn();

    render(
      <AdvisorMonthOverview
        appointments={[
          makeAppt('P1', 'PENDING', 4),
          makeAppt('A1', 'AWAITING_REPORT', -2),
          makeAppt('S1', 'ACCEPTED', 8),
          makeAppt('C1', 'COMPLETED', -10),
        ]}
        activeStatus=""
        isLoading={false}
        onStatusFilter={onStatusFilter}
      />,
    );

    expect(screen.queryByText('Pending')).not.toBeInTheDocument();
    expect(screen.queryByText('Awaiting report')).not.toBeInTheDocument();
    expect(screen.getByText('Coming soon')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();

    await user.click(screen.getByText('Coming soon'));
    expect(onStatusFilter).toHaveBeenCalledWith('ACCEPTED');
  });

  it('clears the filter when clicking the currently active stat tile', async () => {
    const user = userEvent.setup();
    const onStatusFilter = vi.fn();

    render(
      <AdvisorMonthOverview
        appointments={[makeAppt('S1', 'ACCEPTED', 4)]}
        activeStatus="ACCEPTED"
        isLoading={false}
        onStatusFilter={onStatusFilter}
      />,
    );

    await user.click(screen.getByText('Coming soon'));
    expect(onStatusFilter).toHaveBeenCalledWith('');
  });
});
