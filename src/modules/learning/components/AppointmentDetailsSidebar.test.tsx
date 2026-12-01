import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { BookedAppointment } from '../../appointment/types/appointment';
import { AppointmentDetailsSidebar } from './AppointmentDetailsSidebar';

const mockDetailQuery = vi.fn();

vi.mock('../../appointment/hooks/queries/useAppointmentQueries', () => ({
  useStudentAppointmentDetail: (id: string) => mockDetailQuery(id),
}));

const sampleAppointment: BookedAppointment = {
  id: 'appt-1',
  studentId: 'stu-1',
  studentName: 'Nguyen Van A',
  studentCode: 'SE190001',
  advisorId: 'adv-1',
  advisorName: 'Do Van Mai',
  startTime: new Date(Date.now() + 2 * 3600_000).toISOString(),
  endTime: new Date(Date.now() + 3.5 * 3600_000).toISOString(),
  reason: 'Review capstone electives',
  status: 'ACCEPTED',
  decisionNote: 'Please bring your transcript.',
  consultationSummary: 'Agreed on 3 electives.',
  createdAt: '2026-12-01T10:15:00',
  confirmedAt: '2026-12-01T11:00:00',
  consultationMode: 'MEET',
  meetingLink: 'https://meet.google.com/abc-defg-hij',
};

describe('AppointmentDetailsSidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDetailQuery.mockReturnValue({ data: undefined, isLoading: false });
  });

  it('renders metadata grid, duration pill, meeting link, notes, and timestamps', () => {
    render(<AppointmentDetailsSidebar appointmentId="appt-1" appointment={sampleAppointment} />);

    expect(screen.getByText('Appointment details')).toBeInTheDocument();
    expect(screen.getByText('Coming soon')).toBeInTheDocument();
    expect(screen.getByText('Do Van Mai')).toBeInTheDocument();
    expect(screen.getByText('Google Meet')).toBeInTheDocument();
    expect(screen.getByText('90m')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /join meet/i })).toHaveAttribute(
      'href',
      'https://meet.google.com/abc-defg-hij',
    );
    expect(screen.getByText('Review capstone electives')).toBeInTheDocument();
    expect(screen.getByText('Please bring your transcript.')).toBeInTheDocument();
    expect(screen.getByText('Agreed on 3 electives.')).toBeInTheDocument();
    expect(screen.getByText(/Booked/i)).toBeInTheDocument();
    expect(screen.getByText(/Confirmed/i)).toBeInTheDocument();
  });

  it('omits optional blocks when empty', () => {
    const minimal: BookedAppointment = {
      ...sampleAppointment,
      consultationMode: 'CHAT',
      meetingLink: null,
      location: null,
      decisionNote: null,
      consultationSummary: null,
      confirmedAt: null,
    };
    render(<AppointmentDetailsSidebar appointmentId="appt-1" appointment={minimal} />);

    expect(screen.getByText('Chat')).toBeInTheDocument();
    expect(screen.queryByText('Advisor note')).not.toBeInTheDocument();
    expect(screen.queryByText('Consultation summary')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /join meet/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Confirmed/i)).not.toBeInTheDocument();
  });

  it('renders an error alert when appointment cannot be loaded', () => {
    render(<AppointmentDetailsSidebar appointmentId="missing" appointment={null} />);

    expect(screen.getByRole('alert')).toHaveTextContent(/unable to load this appointment/i);
  });
});
