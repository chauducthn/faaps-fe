import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdvisorReportRatingForm } from './AdvisorReportRatingForm';

const mockGetReport = vi.fn();
const mockGetRevisions = vi.fn();
const mockGetRatings = vi.fn();
const mockSaveReport = vi.fn();
const mockSubmitRating = vi.fn();

vi.mock('../../services/appointmentService', () => ({
  appointmentService: {
    getReport: (...args: unknown[]) => mockGetReport(...args),
    getReportRevisions: (...args: unknown[]) => mockGetRevisions(...args),
    getRatings: (...args: unknown[]) => mockGetRatings(...args),
    saveReport: (...args: unknown[]) => mockSaveReport(...args),
    submitRating: (...args: unknown[]) => mockSubmitRating(...args),
  },
}));

function renderForm() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AdvisorReportRatingForm appointmentId="appt-1" />
    </QueryClientProvider>,
  );
}

describe('AdvisorReportRatingForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetReport.mockResolvedValue(null);
    mockGetRevisions.mockResolvedValue([]);
    mockGetRatings.mockResolvedValue({ myRating: null, counterpartRating: null });
    mockSaveReport.mockResolvedValue({ summary: 'Done', outcome: '', internalNote: '', actionItems: [] });
    mockSubmitRating.mockResolvedValue({});
  });

  it('renders a single Submit report button and no separate Submit rating button', () => {
    renderForm();

    expect(screen.getByRole('button', { name: 'Submit report' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /submit rating/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /save report/i })).not.toBeInTheDocument();
  });

  it('saves only the report when rating scores are left blank', async () => {
    renderForm();

    await userEvent.type(screen.getByLabelText(/summary/i), 'Reviewed semester plan');
    await userEvent.click(screen.getByRole('button', { name: 'Submit report' }));

    expect(mockSaveReport).toHaveBeenCalledTimes(1);
    expect(mockSubmitRating).not.toHaveBeenCalled();
  });

  it('blocks submit when rating is only partially filled, then submits both when complete', async () => {
    renderForm();

    await userEvent.type(screen.getByLabelText(/summary/i), 'Reviewed semester plan');
    await userEvent.click(screen.getByRole('button', { name: 'Overall: 5 stars' }));

    expect(screen.getByRole('button', { name: 'Submit report' })).toBeDisabled();
    expect(screen.getByText(/rate all 4 criteria/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Preparation: 4 stars' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cooperation: 5 stars' }));
    await userEvent.click(screen.getByRole('button', { name: 'Punctuality: 4 stars' }));

    const submitBtn = screen.getByRole('button', { name: 'Submit report' });
    expect(submitBtn).toBeEnabled();
    await userEvent.click(submitBtn);

    expect(mockSaveReport).toHaveBeenCalledTimes(1);
    expect(mockSubmitRating).toHaveBeenCalledTimes(1);
  });
});
