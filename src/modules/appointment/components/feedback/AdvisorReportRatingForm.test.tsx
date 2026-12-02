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

  it('omits Outcome, Rating comment, and Action items fields', () => {
    renderForm();

    expect(screen.getByRole('button', { name: 'Submit report' })).toBeInTheDocument();
    expect(screen.queryByText('Outcome')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Rating comment')).not.toBeInTheDocument();
    expect(screen.queryByText('Action items')).not.toBeInTheDocument();
  });

  it('requires all 4 star ratings before enabling Submit report, then submits both report and rating', async () => {
    renderForm();

    await userEvent.type(screen.getByLabelText(/summary/i), 'Reviewed semester plan');
    expect(screen.getByRole('button', { name: 'Submit report' })).toBeDisabled();
    expect(screen.getByText(/please rate all 4 required criteria/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Overall: 5 stars' }));
    expect(screen.getByRole('button', { name: 'Submit report' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Preparation: 4 stars' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cooperation: 5 stars' }));
    await userEvent.click(screen.getByRole('button', { name: 'Punctuality: 4 stars' }));

    const submitBtn = screen.getByRole('button', { name: 'Submit report' });
    expect(submitBtn).toBeEnabled();
    await userEvent.click(submitBtn);

    expect(mockSaveReport).toHaveBeenCalledTimes(1);
    expect(mockSubmitRating).toHaveBeenCalledTimes(1);
  });

  it('allows updating the report when rating was already submitted', async () => {
    mockGetRatings.mockResolvedValue({
      myRating: { overall: 5, criterion1: 5, criterion2: 5, criterion3: 5, comment: '' },
      counterpartRating: null,
    });
    renderForm();

    expect(await screen.findByText(/your rating has been submitted/i)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/summary/i), 'Updated summary');
    await userEvent.click(screen.getByRole('button', { name: 'Submit report' }));

    expect(mockSaveReport).toHaveBeenCalledTimes(1);
    expect(mockSubmitRating).not.toHaveBeenCalled();
  });
});
