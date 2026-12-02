import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { AdvisorAppointment } from '../../types/appointment';
import { PendingReportGate } from './PendingReportGate';

const mockQuery = vi.fn();

vi.mock('../../hooks/queries/useAppointmentQueries', () => ({
  useAllAdvisorAppointments: () => mockQuery(),
}));

vi.mock('./MarkAbsentControl', () => ({
  MarkAbsentControl: ({ onMarked }: { onMarked: () => void }) => (
    <button type="button" onClick={onMarked}>Mock mark absent</button>
  ),
}));

vi.mock('./AdvisorReportRatingForm', () => ({
  AdvisorReportRatingForm: ({ appointmentId, onSubmitted }: { appointmentId: string; onSubmitted?: () => void }) => (
    <div data-testid="report-form">
      Report {appointmentId}
      <button type="button" onClick={onSubmitted}>Mock submit</button>
    </div>
  ),
}));

const appt = (overrides: Partial<AdvisorAppointment>): AdvisorAppointment => ({
  id: 'a1',
  studentId: 's1',
  studentName: 'Nguyen Van A',
  studentCode: null,
  startTime: '2020-01-01T09:00:00',
  endTime: '2020-01-01T09:30:00',
  reason: '',
  status: 'AWAITING_REPORT',
  decisionNote: null,
  consultationSummary: null,
  createdAt: '2019-12-31T08:00:00',
  reportSubmittedAt: null,
  ...overrides,
});

describe('PendingReportGate', () => {
  it('blocks with an undismissable report form for an ended session without a report', () => {
    mockQuery.mockReturnValue({ data: [appt({})], refetch: vi.fn() });
    render(<PendingReportGate />);

    expect(screen.getByText('Report required: Nguyen Van A')).toBeInTheDocument();
    expect(screen.getByTestId('report-form')).toHaveTextContent('Report a1');
    expect(screen.queryByRole('button', { name: /close/i })).not.toBeInTheDocument();
  });

  it('renders nothing once every ended session has its report', () => {
    mockQuery.mockReturnValue({ data: [appt({ reportSubmittedAt: '2020-01-01T10:00:00' })], refetch: vi.fn() });
    render(<PendingReportGate />);
    expect(screen.queryByTestId('report-form')).not.toBeInTheDocument();
  });

  it('refetches while an ended session is still waiting for the server to request its report', () => {
    const refetch = vi.fn();
    mockQuery.mockReturnValue({ data: [appt({ status: 'ACCEPTED' })], refetch });
    render(<PendingReportGate />);
    expect(screen.queryByTestId('report-form')).not.toBeInTheDocument();
    expect(refetch).toHaveBeenCalled();
  });

  it('closes as soon as the report is submitted, without waiting for a refetch', () => {
    mockQuery.mockReturnValue({ data: [appt({})], refetch: vi.fn() });
    render(<PendingReportGate />);
    fireEvent.click(screen.getByRole('button', { name: 'Mock submit' }));
    expect(screen.queryByTestId('report-form')).not.toBeInTheDocument();
  });

  it('moves on to the next overdue session after one is filed', () => {
    mockQuery.mockReturnValue({
      data: [appt({ id: 'a1' }), appt({ id: 'a2', studentName: 'Tran Thi B', endTime: '2020-01-02T09:30:00' })],
      refetch: vi.fn(),
    });
    render(<PendingReportGate />);
    expect(screen.getByTestId('report-form')).toHaveTextContent('Report a1');
    fireEvent.click(screen.getByRole('button', { name: 'Mock submit' }));
    expect(screen.getByText('Report required: Tran Thi B')).toBeInTheDocument();
  });

  it('never blocks when the API does not provide reportSubmittedAt (older backend)', () => {
    const { reportSubmittedAt: _omitted, ...legacy } = appt({});
    mockQuery.mockReturnValue({ data: [legacy], refetch: vi.fn() });
    render(<PendingReportGate />);
    expect(screen.queryByTestId('report-form')).not.toBeInTheDocument();
  });

  it('offers the no-show alternative only while the session is still open', () => {
    mockQuery.mockReturnValue({ data: [appt({})], refetch: vi.fn() });
    const { unmount } = render(<PendingReportGate />);
    fireEvent.click(screen.getByRole('button', { name: 'Mock mark absent' }));
    expect(screen.queryByTestId('report-form')).not.toBeInTheDocument();
    unmount();

    // A legacy COMPLETED session without a report can only be resolved with the report.
    mockQuery.mockReturnValue({ data: [appt({ status: 'COMPLETED' })], refetch: vi.fn() });
    render(<PendingReportGate />);
    expect(screen.getByTestId('report-form')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mock mark absent' })).not.toBeInTheDocument();
  });
});
