import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { AdvisorSessionInfoBody } from './AdvisorSessionInfoBody';

const minutesFromNow = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

// Relative times keep "upcoming" upcoming whenever the suite runs.
const base: AdvisorAppointment = {
  id: 'appt-1',
  studentId: 'stu-1',
  studentName: 'Pham Minh Nhat',
  studentCode: 'SE182965',
  startTime: minutesFromNow(120),
  endTime: minutesFromNow(150),
  reason: 'demo meet',
  status: 'ACCEPTED',
  decisionNote: null,
  consultationSummary: null,
  createdAt: '2026-12-02T14:56:00',
  consultationMode: 'MEET',
  meetingLink: 'https://meet.google.com/obv-zvyr-aac',
  confirmedAt: '2026-12-02T15:03:00',
};

function renderBody(overrides: Partial<AdvisorAppointment> = {}) {
  const onOpenModal = vi.fn();
  const onOpenReport = vi.fn();
  render(
    <MemoryRouter>
      <AdvisorSessionInfoBody shown={{ ...base, ...overrides }} onOpenModal={onOpenModal} onOpenReport={onOpenReport} />
    </MemoryRouter>,
  );
  return { onOpenModal, onOpenReport };
}

describe('AdvisorSessionInfoBody', () => {
  it('shows progress, the meeting link with Join, and the booking reason, with no action while upcoming', () => {
    renderBody();

    expect(screen.getByLabelText('Session progress')).toBeInTheDocument();
    expect(screen.getByText('https://meet.google.com/obv-zvyr-aac')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /join/i })).toHaveAttribute('href', 'https://meet.google.com/obv-zvyr-aac');
    expect(screen.getByText('demo meet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /write report|review request/i })).not.toBeInTheDocument();
  });

  it('asks for the report once the session is awaiting it', async () => {
    const user = userEvent.setup();
    const { onOpenReport } = renderBody({ status: 'AWAITING_REPORT' });

    await user.click(screen.getByRole('button', { name: 'Write report' }));

    expect(onOpenReport).toHaveBeenCalledOnce();
  });

  it('offers End session once a Meet session has started, which opens the report', async () => {
    const user = userEvent.setup();
    const { onOpenReport } = renderBody({ startTime: minutesFromNow(-10), endTime: minutesFromNow(20) });

    await user.click(screen.getByRole('button', { name: 'End session' }));

    expect(onOpenReport).toHaveBeenCalledOnce();
  });

  it('does not offer End session before a Meet session starts', () => {
    renderBody({ startTime: minutesFromNow(3), endTime: minutesFromNow(33) });

    expect(screen.queryByRole('button', { name: 'End session' })).not.toBeInTheDocument();
  });

  it('sends a pending request to review and explains the missing Meet link', async () => {
    const user = userEvent.setup();
    const { onOpenModal } = renderBody({ status: 'PENDING', meetingLink: null });

    expect(screen.getByText('A Meet link is created when you accept.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Review request' }));

    expect(onOpenModal).toHaveBeenCalledOnce();
  });

  it('never renders a non-http meeting link as a clickable Join', () => {
    renderBody({ meetingLink: 'javascript:alert(1)' });

    expect(screen.queryByRole('link', { name: /join/i })).not.toBeInTheDocument();
    expect(screen.getByText('No Google Meet link available.')).toBeInTheDocument();
  });

  it('shows the location for in-person sessions', () => {
    renderBody({ consultationMode: 'OFFLINE', meetingLink: null, location: 'Room 401' });

    expect(screen.getByText('Meeting location')).toBeInTheDocument();
    expect(screen.getByText('Room 401')).toBeInTheDocument();
  });
});
