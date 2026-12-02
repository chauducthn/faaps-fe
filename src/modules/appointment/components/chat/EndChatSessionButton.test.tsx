import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AppointmentChatMessage } from '../../services/appointmentService';
import { EndChatSessionButton, hasHumanNonAiMessage } from './EndChatSessionButton';

const msg = (senderRole: AppointmentChatMessage['senderRole'], content: string): AppointmentChatMessage => ({
  id: content, appointmentId: 'a1', senderUserId: null, senderRole, senderName: null,
  invokedByUserId: null, content, createdAt: '2026-12-02T12:00:00Z',
});

describe('EndChatSessionButton', () => {
  it('opens the report instead of ending directly', async () => {
    const user = userEvent.setup();
    const onEnd = vi.fn();
    render(<EndChatSessionButton canEnd onEnd={onEnd} />);
    await user.click(screen.getByRole('button', { name: /end session/i }));
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('stays disabled until someone has really talked', async () => {
    const user = userEvent.setup();
    const onEnd = vi.fn();
    render(<EndChatSessionButton canEnd={false} onEnd={onEnd} />);
    await user.click(screen.getByRole('button', { name: /end session/i }));
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('counts only human messages that are not @AI requests', () => {
    expect(hasHumanNonAiMessage([])).toBe(false);
    expect(hasHumanNonAiMessage([msg('STUDENT', '@AI help'), msg('AI', 'Sure')])).toBe(false);
    expect(hasHumanNonAiMessage([msg('ADVISOR', '   ')])).toBe(false);
    expect(hasHumanNonAiMessage([msg('STUDENT', '@AI help'), msg('ADVISOR', 'Let us finalize')])).toBe(true);
  });
});
