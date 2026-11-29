import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { StatusFilterMenu } from './CurriculumTableToolbar';

const counts = { ALL: 6, PASSED: 0, IN_PROGRESS: 0, FAILED: 1, NOT_TAKEN: 5 };

describe('StatusFilterMenu', () => {
  it('always lists every status, disables the empty ones and applies a pick', () => {
    const onChange = vi.fn();
    render(<StatusFilterMenu counts={counts} statusFilter="ALL" onStatusFilterChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Filter by status: All' }));
    const menu = screen.getByRole('menu', { name: 'Filter by status' });
    expect(menu.textContent).toBe('All6Passed0Studying0Failed1Remaining5');
    expect(screen.getByRole('menuitemradio', { name: /Passed/ })).toBeDisabled();
    expect(screen.getByRole('menuitemradio', { name: /Studying/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Failed/ }));
    expect(onChange).toHaveBeenCalledWith('FAILED');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
