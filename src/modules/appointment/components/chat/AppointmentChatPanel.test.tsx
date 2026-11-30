import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppointmentChatPanel } from './AppointmentChatPanel';

Element.prototype.scrollIntoView = vi.fn();

vi.mock('../../hooks/useAppointmentChannel', () => ({
  appointmentChatKey: (id: string) => ['appointment-chat', id],
  useAppointmentChannel: () => false,
}));

vi.mock('../../services/appointmentService', () => ({
  appointmentService: {
    getChatMessages: vi.fn().mockResolvedValue([
      {
        id: 'm1',
        appointmentId: 'a1',
        senderUserId: null,
        senderRole: 'AI',
        senderName: null,
        invokedByUserId: 'u1',
        content: 'Consider retaking MAD101 next semester.',
        createdAt: '2026-12-01T02:00:00Z',
      },
    ]),
    sendChatMessage: vi.fn().mockResolvedValue({
      id: 'm2',
      appointmentId: 'a1',
      senderUserId: 'u1',
      senderRole: 'STUDENT',
      senderName: 'Student',
      invokedByUserId: null,
      content: '@AI suggest courses',
      createdAt: '2026-12-01T02:01:00Z',
    }),
  },
}));

function renderPanel(readOnly = false) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AppointmentChatPanel appointmentId="a1" role="student" readOnly={readOnly} />
    </QueryClientProvider>,
  );
}

describe('AppointmentChatPanel', () => {
  it('renders AI shared reply bubble and suggests @AI when typing @', async () => {
    const user = userEvent.setup();
    renderPanel(false);

    expect(await screen.findByText('AI · shared reply')).toBeInTheDocument();
    expect(screen.getByText(/Consider retaking MAD101/i)).toBeInTheDocument();

    const input = screen.getByLabelText('Appointment chat message');
    await user.type(input, '@');
    const aiBtn = screen.getByRole('button', { name: '@AI' });
    await user.click(aiBtn);
    expect(input).toHaveValue('@AI ');
  });

  it('shows read-only banner when appointment is closed', async () => {
    renderPanel(true);
    expect(await screen.findByText(/chat is read-only/i)).toBeInTheDocument();
    expect(screen.queryByLabelText('Appointment chat message')).not.toBeInTheDocument();
  });
});
