import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppointmentRatingForm } from './AppointmentFeedback';
import { appointmentService } from '../../services/appointmentService';

vi.mock('../../services/appointmentService', () => ({
  appointmentService: { getRatings: vi.fn(), submitRating: vi.fn() },
}));

function renderForm() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <AppointmentRatingForm appointmentId="a1" role="student" />
    </QueryClientProvider>,
  );
}

describe('AppointmentRatingForm', () => {
  beforeEach(() => {
    vi.mocked(appointmentService.getRatings).mockReset();
    vi.mocked(appointmentService.submitRating).mockReset();
  });

  it('shows the submitted feedback itself instead of a bare confirmation', async () => {
    const user = userEvent.setup();
    vi.mocked(appointmentService.getRatings).mockResolvedValue({ myRating: null, counterpartRating: null });
    vi.mocked(appointmentService.submitRating).mockResolvedValue({ submitted: true });
    renderForm();

    for (const label of ['Overall', 'Helpfulness', 'Punctuality', 'Attitude']) {
      await user.click(await screen.findByRole('button', { name: `${label}: 4 stars` }));
    }
    await user.type(screen.getByLabelText('Comment'), 'Very clear advice');
    await user.click(screen.getByRole('button', { name: 'Submit rating' }));

    const card = await screen.findByRole('region', { name: 'Your feedback' });
    expect(card).toHaveTextContent('4/5');
    expect(card).toHaveTextContent('Very clear advice');
    expect(screen.getByRole('img', { name: 'Helpfulness: 4 of 5 stars' })).toBeInTheDocument();
    expect(screen.queryByText(/rating has been submitted/i)).not.toBeInTheDocument();
  });

  it('renders an existing rating from the server without the form', async () => {
    vi.mocked(appointmentService.getRatings).mockResolvedValue({
      myRating: {
        id: 'r1', raterUserId: 's1', raterRole: 'STUDENT', createdAt: '2026-12-02T12:40:00',
        overall: 5, criterion1: 5, criterion2: 3, criterion3: 4, comment: '',
      },
      counterpartRating: null,
    });
    renderForm();

    await waitFor(() => expect(screen.getByRole('region', { name: 'Your feedback' })).toHaveTextContent('5/5'));
    expect(screen.getByRole('img', { name: 'Punctuality: 3 of 5 stars' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit rating' })).not.toBeInTheDocument();
  });
});

describe('AppointmentRatingForm — locked', () => {
  it('shows why it is locked up top and hides the unusable comment and submit', async () => {
    vi.mocked(appointmentService.getRatings).mockResolvedValue({ myRating: null, counterpartRating: null })
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <AppointmentRatingForm appointmentId="a1" role="student" disabled disabledReason="Available after the session starts." />
      </QueryClientProvider>,
    )

    expect(await screen.findByText('Available after the session starts.')).toBeInTheDocument()
    expect(screen.getByText('Locked')).toBeInTheDocument()
    expect(screen.queryByLabelText('Comment')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit rating' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Overall: 5 stars' })).toBeDisabled()
  })
})
