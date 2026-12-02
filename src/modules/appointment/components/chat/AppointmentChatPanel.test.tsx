import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppointmentChatPanel } from './AppointmentChatPanel';
import { appointmentService } from '../../services/appointmentService';
import type { AppointmentChannelState } from '../../hooks/useAppointmentChannel';

Element.prototype.scrollIntoView = vi.fn();

const mockChannelState = vi.fn<() => AppointmentChannelState>();

vi.mock('../../hooks/useAppointmentChannel', () => ({
  appointmentChatKey: (id: string) => ['appointment-chat', id],
  useAppointmentChannel: () => mockChannelState(),
}));

vi.mock('../../services/appointmentService', () => ({
  appointmentService: {
    getChatMessages: vi.fn().mockResolvedValue([
      {
        id: 'm0',
        appointmentId: 'a1',
        senderUserId: 'u2',
        senderRole: 'ADVISOR',
        senderName: 'Nguyen Van A',
        senderAvatarUrl: 'https://cdn.example/advisor.png',
        invokedByUserId: null,
        content: 'Hello, how can I help?',
        createdAt: '2026-12-01T01:59:00Z',
      },
      {
        id: 'm1',
        appointmentId: 'a1',
        senderUserId: null,
        senderRole: 'AI',
        senderName: null,
        senderAvatarUrl: null,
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
      senderAvatarUrl: null,
      invokedByUserId: null,
      content: '@AI suggest courses',
      createdAt: '2026-12-01T02:01:00Z',
    }),
    sendTypingStatus: vi.fn().mockResolvedValue(undefined),
  },
}));

type PanelProps = {
  readOnly?: boolean;
  disabled?: boolean;
  disabledReason?: string | null;
  role?: 'student' | 'advisor';
};

function renderPanel({ role = 'student', ...props }: PanelProps = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AppointmentChatPanel
        appointmentId="a1"
        role={role}
        onEndSession={role === 'advisor' ? vi.fn() : undefined}
        {...props}
      />
    </QueryClientProvider>,
  );
}

describe('AppointmentChatPanel', () => {
  beforeEach(() => {
    mockChannelState.mockReturnValue({
      connected: true,
      aiTyping: false,
      streamingAiMessage: null,
      typingUser: null,
      latestAiMessageId: null,
    });
  });

  it('renders participant avatar, AI shared reply, live badge and suggests @AI when typing @', async () => {
    const user = userEvent.setup();
    renderPanel();

    expect(await screen.findByText('AI · shared reply')).toBeInTheDocument();
    expect(screen.getByText(/Consider retaking MAD101/i)).toBeInTheDocument();
    expect(screen.getAllByAltText('Nguyen Van A avatar').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Online')).toBeInTheDocument();

    const input = screen.getByLabelText('Appointment chat message');
    await user.type(input, '@');
    const listbox = screen.getByRole('listbox', { name: 'Mention suggestions' });
    expect(listbox).toBeInTheDocument();
    const aiOption = screen.getByRole('option', { name: /AI Assistant/i });
    await user.click(aiOption);
    expect(screen.getByRole('button', { name: 'Remove @AI tag' })).toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(screen.queryByRole('listbox', { name: 'Mention suggestions' })).not.toBeInTheDocument();
  });

  it('shows typing indicators for counterpart and AI', async () => {
    mockChannelState.mockReturnValue({
      connected: true,
      aiTyping: true,
      streamingAiMessage: null,
      typingUser: { senderRole: 'ADVISOR', senderName: 'Nguyen Van A', senderAvatarUrl: null },
      latestAiMessageId: null,
    });
    renderPanel();

    expect((await screen.findAllByText(/Nguyen Van A is typing/i)).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/AI is answering/i).length).toBeGreaterThanOrEqual(1);
  });

  it('renders live streaming AI tokens as they arrive', async () => {
    mockChannelState.mockReturnValue({
      connected: true,
      aiTyping: false,
      streamingAiMessage: { id: 'stream-1', content: 'Streaming reply token by token' },
      typingUser: null,
      latestAiMessageId: null,
    });
    renderPanel();

    expect(await screen.findByText(/Streaming reply token by token/i)).toBeInTheDocument();
  });

  it('shows read-only banner when appointment is closed', async () => {
    renderPanel({ readOnly: true });
    expect(await screen.findByText(/chat is read-only/i)).toBeInTheDocument();
    expect(screen.queryByLabelText('Appointment chat message')).not.toBeInTheDocument();
  });

  it('keeps chat visible with disabled input and reason outside the active window', async () => {
    renderPanel({ disabled: true, disabledReason: 'Chat unlocks 5 minutes before the session starts.' });
    expect(await screen.findByText(/5 minutes before/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Appointment chat message')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
  });

  it('enables End session only after a non-AI human message exists', async () => {
    vi.mocked(appointmentService.getChatMessages).mockResolvedValueOnce([
      {
        id: 'm-ai-ask',
        appointmentId: 'a1',
        senderUserId: 's1',
        senderRole: 'STUDENT',
        senderName: 'Student A',
        invokedByUserId: null,
        content: '@AI check my GPA',
        createdAt: '2026-12-02T09:00:00Z',
      },
      {
        id: 'm-ai-reply',
        appointmentId: 'a1',
        senderUserId: null,
        senderRole: 'AI',
        senderName: null,
        invokedByUserId: 's1',
        content: 'Your GPA is 6.54.',
        createdAt: '2026-12-02T09:00:05Z',
      },
    ]);

    const { unmount } = renderPanel({ role: 'advisor' });
    expect(await screen.findByText(/Your GPA is 6.54/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /end session/i })).toBeDisabled();
    unmount();

    renderPanel({ role: 'advisor' });
    expect(await screen.findByText(/Hello, how can I help/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /end session/i })).toBeEnabled();
  });

  it('never shows End session to the student', async () => {
    renderPanel({ role: 'student' });
    expect(await screen.findByText(/Hello, how can I help/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /end session/i })).not.toBeInTheDocument();
  });

  it('does not send while an IME composition is confirmed with Enter', async () => {
    vi.mocked(appointmentService.sendChatMessage).mockClear();
    renderPanel();
    const input = await screen.findByRole('textbox');
    fireEvent.change(input, { target: { value: 'da em chao thay' } });
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229, isComposing: true });
    expect(appointmentService.sendChatMessage).not.toHaveBeenCalled();
  });

  it('sends a message once even when Enter fires twice before re-render', async () => {
    vi.mocked(appointmentService.sendChatMessage).mockClear();
    renderPanel();
    const input = await screen.findByRole('textbox');
    fireEvent.change(input, { target: { value: 'hello em' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(appointmentService.sendChatMessage).toHaveBeenCalledTimes(1));
    expect(appointmentService.sendChatMessage).toHaveBeenCalledWith('a1', 'student', 'hello em');
  });
});
