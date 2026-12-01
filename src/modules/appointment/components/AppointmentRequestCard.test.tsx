import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AdvisorAppointment } from '../types/appointment';
import { AppointmentRequestCard } from './AppointmentRequestCard';

const BASE_APPOINTMENT: AdvisorAppointment = {
  id: 'appt-1',
  studentId: 'stu-1',
  studentName: 'Pham Minh Nhat',
  studentCode: 'SE180001',
  startTime: '2026-12-02T01:00:00',
  endTime: '2026-12-02T02:30:00',
  reason: 'Discuss graduation roadmap',
  status: 'AWAITING_REPORT',
  decisionNote: null,
  consultationSummary: null,
  createdAt: '2026-12-01T10:00:00',
  consultationMode: 'CHAT',
};

describe('AppointmentRequestCard', () => {
  it('renders time range, student info, mode, reason, and status badge', () => {
    render(<AppointmentRequestCard appointment={BASE_APPOINTMENT} onSelect={vi.fn()} />);

    expect(screen.getByText('01:00')).toBeInTheDocument();
    expect(screen.getByText('02:30')).toBeInTheDocument();
    expect(screen.getByText('Pham Minh Nhat')).toBeInTheDocument();
    expect(screen.getByText('SE180001')).toBeInTheDocument();
    expect(screen.getByText('Discuss graduation roadmap')).toBeInTheDocument();
    expect(screen.getByText('Chat')).toHaveClass('h-6', 'w-[88px]', 'justify-center');
    expect(screen.getByText('Awaiting report')).toHaveClass('h-6', 'w-[112px]', 'justify-center');
  });

  it('calls onSelect with the appointment when clicked', async () => {
    const onSelect = vi.fn();
    render(<AppointmentRequestCard appointment={BASE_APPOINTMENT} onSelect={onSelect} />);

    await userEvent.click(screen.getByRole('button'));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(BASE_APPOINTMENT);
  });

  it('renders readable labels for MEET and OFFLINE consultation modes', () => {
    const { rerender } = render(
      <AppointmentRequestCard appointment={{ ...BASE_APPOINTMENT, consultationMode: 'MEET' }} onSelect={vi.fn()} />,
    );
    expect(screen.getByText('Meet')).toBeInTheDocument();

    rerender(
      <AppointmentRequestCard appointment={{ ...BASE_APPOINTMENT, consultationMode: 'OFFLINE' }} onSelect={vi.fn()} />,
    );
    expect(screen.getByText('In person')).toBeInTheDocument();
  });

  it('handles missing optional fields gracefully', () => {
    render(
      <AppointmentRequestCard
        appointment={{
          ...BASE_APPOINTMENT,
          studentName: '',
          studentCode: null,
          reason: '',
          endTime: '',
          consultationMode: null,
          status: 'PENDING',
        }}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.queryByText('Chat')).not.toBeInTheDocument();
    expect(screen.queryByText('SE180001')).not.toBeInTheDocument();
  });

  it('allows selecting COMPLETED/REJECTED and disables other statuses in selection mode', async () => {
    const onToggleSelect = vi.fn();
    const { rerender } = render(
      <AppointmentRequestCard
        appointment={{ ...BASE_APPOINTMENT, status: 'COMPLETED' }}
        onSelect={vi.fn()}
        selectionMode
        selected={false}
        onToggleSelect={onToggleSelect}
      />,
    );

    const completedBtn = screen.getByRole('button');
    expect(completedBtn).toBeEnabled();
    await userEvent.click(completedBtn);
    expect(onToggleSelect).toHaveBeenCalledWith('appt-1');

    rerender(
      <AppointmentRequestCard
        appointment={{ ...BASE_APPOINTMENT, status: 'NO_SHOW' }}
        onSelect={vi.fn()}
        selectionMode
        selected={false}
        onToggleSelect={onToggleSelect}
      />,
    );
    expect(screen.getByRole('button')).toBeEnabled();

    rerender(
      <AppointmentRequestCard
        appointment={{ ...BASE_APPOINTMENT, status: 'CANCELLED' }}
        onSelect={vi.fn()}
        selectionMode
        selected={false}
        onToggleSelect={onToggleSelect}
      />,
    );
    expect(screen.getByRole('button')).toBeEnabled();

    rerender(
      <AppointmentRequestCard
        appointment={{ ...BASE_APPOINTMENT, status: 'EXPIRED' }}
        onSelect={vi.fn()}
        selectionMode
        selected={false}
        onToggleSelect={onToggleSelect}
      />,
    );
    expect(screen.getByRole('button')).toBeEnabled();

    rerender(
      <AppointmentRequestCard
        appointment={{ ...BASE_APPOINTMENT, status: 'PENDING' }}
        onSelect={vi.fn()}
        selectionMode
        selected={false}
        onToggleSelect={onToggleSelect}
      />,
    );
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('shows time-aware labels for ACCEPTED sessions', () => {
    const now = Date.now();
    const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();

    const { rerender } = render(
      <AppointmentRequestCard
        appointment={{
          ...BASE_APPOINTMENT,
          status: 'ACCEPTED',
          startTime: iso(60 * 60 * 1000),
          endTime: iso(90 * 60 * 1000),
        }}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText('Coming soon')).toBeInTheDocument();

    rerender(
      <AppointmentRequestCard
        appointment={{
          ...BASE_APPOINTMENT,
          status: 'ACCEPTED',
          startTime: iso(10 * 60 * 1000),
          endTime: iso(40 * 60 * 1000),
        }}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText('Starting soon')).toBeInTheDocument();

    rerender(
      <AppointmentRequestCard
        appointment={{
          ...BASE_APPOINTMENT,
          status: 'ACCEPTED',
          startTime: iso(-10 * 60 * 1000),
          endTime: iso(20 * 60 * 1000),
        }}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText('Advising')).toBeInTheDocument();

    rerender(
      <AppointmentRequestCard
        appointment={{
          ...BASE_APPOINTMENT,
          status: 'ACCEPTED',
          startTime: iso(-27 * 60 * 1000),
          endTime: iso(3 * 60 * 1000),
        }}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText('Ending soon')).toBeInTheDocument();

    rerender(
      <AppointmentRequestCard
        appointment={{
          ...BASE_APPOINTMENT,
          status: 'ACCEPTED',
          startTime: iso(-60 * 60 * 1000),
          endTime: iso(-30 * 60 * 1000),
        }}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText('Needs review')).toBeInTheDocument();
  });
});
