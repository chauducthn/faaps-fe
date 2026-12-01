import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { BookedAppointment } from '../../appointment/types/appointment';
import { ActiveSessionPane } from './ActiveSessionPane';

const mockDetailQuery = vi.fn();

vi.mock('../../appointment/hooks/queries/useAppointmentQueries', () => ({
  useStudentAppointmentDetail: (id: string) => mockDetailQuery(id),
}));

vi.mock('../../appointment/components/chat/AppointmentChatPanel', () => ({
  AppointmentChatPanel: ({ appointmentId, readOnly }: { appointmentId: string; readOnly?: boolean }) => (
    <div data-testid="chat-panel" data-readonly={String(Boolean(readOnly))}>
      Chat {appointmentId}
    </div>
  ),
}));

vi.mock('../../appointment/components/feedback/AppointmentFeedback', () => ({
  StudentAppointmentReport: ({ appointmentId }: { appointmentId: string }) => (
    <div data-testid="session-report">Report {appointmentId}</div>
  ),
  AppointmentRatingForm: ({ appointmentId }: { appointmentId: string }) => (
    <div data-testid="rating-form">Rating {appointmentId}</div>
  ),
}));

const NOW_MS = new Date('2026-12-02T12:00:00').getTime();

const makeAppointment = (overrides: Partial<BookedAppointment> = {}): BookedAppointment => ({
  id: 'appt-1',
  studentId: 'stu-1',
  studentName: 'Nguyen Van A',
  studentCode: 'SE190001',
  advisorId: 'adv-1',
  advisorName: 'Do Van Mai',
  startTime: '2026-12-01T09:00:00',
  endTime: '2026-12-01T10:00:00',
  reason: 'Discuss courses',
  status: 'COMPLETED',
  decisionNote: null,
  consultationSummary: null,
  createdAt: '2026-11-30T08:00:00',
  consultationMode: 'CHAT',
  ...overrides,
});

describe('ActiveSessionPane', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDetailQuery.mockReturnValue({ data: undefined, isLoading: false });
  });

  it('hides chat by default for completed history chat appointments and switches via segmented tabs', async () => {
    const user = userEvent.setup();
    const item = makeAppointment({ id: 'appt-completed', status: 'COMPLETED' });

    render(<ActiveSessionPane appointmentId={item.id} appointment={item} isLive={false} nowMs={NOW_MS} />);

    expect(screen.queryByTestId('chat-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('session-report')).toBeInTheDocument();
    expect(screen.getByTestId('rating-form')).toBeInTheDocument();

    const summaryTab = screen.getByRole('tab', { name: /summary/i });
    const chatTab = screen.getByRole('tab', { name: /chat/i });
    expect(summaryTab).toHaveAttribute('aria-selected', 'true');
    expect(chatTab).toHaveAttribute('aria-selected', 'false');

    await user.click(chatTab);
    expect(screen.getByTestId('chat-panel')).toHaveTextContent('Chat appt-completed');
    expect(screen.queryByTestId('session-report')).not.toBeInTheDocument();
    expect(chatTab).toHaveAttribute('aria-selected', 'true');

    await user.click(summaryTab);
    expect(screen.queryByTestId('chat-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('session-report')).toBeInTheDocument();
  });

  it('hides chat by default for cancelled history chat appointments and resets when switching appointments', async () => {
    const user = userEvent.setup();
    const first = makeAppointment({ id: 'appt-cancelled', status: 'CANCELLED' });
    const second = makeAppointment({ id: 'appt-expired', status: 'EXPIRED' });

    const { rerender } = render(
      <ActiveSessionPane appointmentId={first.id} appointment={first} isLive={false} nowMs={NOW_MS} />,
    );

    expect(screen.queryByTestId('chat-panel')).not.toBeInTheDocument();
    expect(screen.getByText('This appointment is closed')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /chat/i }));
    expect(screen.getByTestId('chat-panel')).toHaveTextContent('Chat appt-cancelled');

    rerender(<ActiveSessionPane appointmentId={second.id} appointment={second} isLive={false} nowMs={NOW_MS} />);
    expect(screen.queryByTestId('chat-panel')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /overview/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps chat visible directly for upcoming chat appointments without history toggle', () => {
    const upcoming = makeAppointment({
      id: 'appt-upcoming',
      status: 'ACCEPTED',
      startTime: '2026-12-03T09:00:00',
      endTime: '2026-12-03T10:00:00',
    });

    render(<ActiveSessionPane appointmentId={upcoming.id} appointment={upcoming} isLive={false} nowMs={NOW_MS} />);

    expect(screen.getByTestId('chat-panel')).toHaveTextContent('Chat appt-upcoming');
    expect(screen.queryByRole('tablist', { name: /session view/i })).not.toBeInTheDocument();
  });

  it('does not render session view toggle for non-chat history appointments', () => {
    const meet = makeAppointment({ id: 'appt-meet', status: 'COMPLETED', consultationMode: 'MEET' });

    render(<ActiveSessionPane appointmentId={meet.id} appointment={meet} isLive={false} nowMs={NOW_MS} />);

    expect(screen.queryByRole('tablist', { name: /session view/i })).not.toBeInTheDocument();
    expect(screen.getByTestId('session-report')).toBeInTheDocument();
  });
});
