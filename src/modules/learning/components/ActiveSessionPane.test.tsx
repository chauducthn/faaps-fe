import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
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

  it('shows a completed chat session as a read-only transcript beside its report and rating', () => {
    const item = makeAppointment({ id: 'appt-completed', status: 'COMPLETED' });

    render(<ActiveSessionPane appointmentId={item.id} appointment={item} isLive={false} nowMs={NOW_MS} />);

    expect(screen.getByTestId('chat-panel')).toHaveTextContent('Chat appt-completed');
    expect(screen.getByTestId('chat-panel')).toHaveAttribute('data-readonly', 'true');
    expect(screen.getByRole('complementary', { name: 'Session brief' })).toBeInTheDocument();
    expect(screen.getByTestId('session-report')).toBeInTheDocument();
    expect(screen.getByTestId('rating-form')).toBeInTheDocument();
    expect(screen.queryByRole('tablist', { name: /session view/i })).not.toBeInTheDocument();
  });

  it('keeps closed chat sessions read-only and follows the selected appointment', () => {
    const first = makeAppointment({ id: 'appt-cancelled', status: 'CANCELLED' });
    const second = makeAppointment({ id: 'appt-expired', status: 'EXPIRED' });

    const { rerender } = render(
      <ActiveSessionPane appointmentId={first.id} appointment={first} isLive={false} nowMs={NOW_MS} />,
    );
    expect(screen.getByTestId('chat-panel')).toHaveTextContent('Chat appt-cancelled');
    expect(screen.getByTestId('chat-panel')).toHaveAttribute('data-readonly', 'true');
    expect(screen.queryByTestId('session-report')).not.toBeInTheDocument();
    expect(screen.queryByTestId('rating-form')).not.toBeInTheDocument();

    rerender(<ActiveSessionPane appointmentId={second.id} appointment={second} isLive={false} nowMs={NOW_MS} />);
    expect(screen.getByTestId('chat-panel')).toHaveTextContent('Chat appt-expired');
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
