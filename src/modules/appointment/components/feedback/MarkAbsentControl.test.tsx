import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MarkAbsentControl } from './MarkAbsentControl';

const mutate = vi.fn();

vi.mock('../../hooks/mutations/useAppointmentMutations', () => ({
  useUpdateAppointmentStatusMutation: () => ({ mutate, isPending: false }),
}));

describe('MarkAbsentControl', () => {
  it('records a no-show with the trimmed note and reports success', async () => {
    const user = userEvent.setup();
    const onMarked = vi.fn();
    mutate.mockImplementation((_vars, opts?: { onSuccess?: () => void }) => opts?.onSuccess?.());
    render(<MarkAbsentControl appointmentId="a1" onMarked={onMarked} />);

    await user.click(screen.getByRole('button', { name: /student did not attend/i }));
    await user.type(screen.getByLabelText('Absence note'), '  waited 15 minutes ');
    await user.click(screen.getByRole('button', { name: 'Mark as no-show' }));

    expect(mutate).toHaveBeenCalledWith(
      { id: 'a1', body: { status: 'NO_SHOW', reason: 'waited 15 minutes' } },
      expect.objectContaining({ onSuccess: onMarked }),
    );
    expect(onMarked).toHaveBeenCalledTimes(1);
  });

  it('sends no reason when the note is blank and can be backed out of', async () => {
    const user = userEvent.setup();
    mutate.mockReset();
    render(<MarkAbsentControl appointmentId="a1" onMarked={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /student did not attend/i }));
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(mutate).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /student did not attend/i }));
    await user.type(screen.getByLabelText('Absence note'), '   ');
    await user.click(screen.getByRole('button', { name: 'Mark as no-show' }));
    expect(mutate).toHaveBeenCalledWith({ id: 'a1', body: { status: 'NO_SHOW', reason: undefined } }, expect.anything());
  });
});
