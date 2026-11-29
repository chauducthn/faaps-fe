import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CourseMoveMenu } from './CourseMoveMenu';

describe('CourseMoveMenu', () => {
  const targets = [
    { sem: 5, label: 'Sem 5', eligible: true, current: true },
    { sem: 6, label: 'Sem 6', eligible: true },
    { sem: 7, label: 'Sem 7', eligible: false, reason: 'Needs PRO192 finished first.' },
  ];

  it('moves to an allowed term and explains a blocked one without selecting the card', async () => {
    const onMove = vi.fn();
    const onCardClick = vi.fn();
    render(
      <div onClick={onCardClick}>
        <CourseMoveMenu courseCode="SWD392" getTargets={() => targets} onMove={onMove} onMoveToPool={vi.fn()} />
      </div>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Move SWD392 to another term' }));
    expect(screen.getByRole('menuitem', { name: /Sem 5/ })).toBeDisabled();
    expect(screen.getByRole('menuitem', { name: /Sem 7/ })).toBeDisabled();
    expect(screen.getByText('Needs PRO192 finished first.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('menuitem', { name: /Sem 6/ }));
    expect(onMove).toHaveBeenCalledWith(6);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(onCardClick).not.toHaveBeenCalled();
  });

  it('offers the course pool', async () => {
    const onMoveToPool = vi.fn();
    render(<CourseMoveMenu courseCode="SWD392" getTargets={() => targets} onMove={vi.fn()} onMoveToPool={onMoveToPool} />);
    await userEvent.click(screen.getByRole('button', { name: 'Move SWD392 to another term' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Course pool' }));
    expect(onMoveToPool).toHaveBeenCalled();
  });
});
