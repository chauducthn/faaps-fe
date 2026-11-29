import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusFilterChips } from './CurriculumTableToolbar';

const counts = { ALL: 6, PASSED: 0, IN_PROGRESS: 0, FAILED: 1, NOT_TAKEN: 5 };

describe('StatusFilterChips', () => {
  it('always lists every status and disables the empty ones', () => {
    render(<StatusFilterChips counts={counts} statusFilter="ALL" onStatusFilterChange={vi.fn()} />);
    const group = screen.getByRole('group', { name: 'Filter by status' });
    expect(group.textContent).toBe('All6Passed0Studying0Failed1Remaining5');
    expect(screen.getByRole('button', { name: /Passed/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Studying/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Failed/ })).toBeEnabled();
  });
});
