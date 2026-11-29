import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlanResetMenu } from './PlanResetMenu';

const base = {
  placementCount: 3,
  draftCount: 6,
  draftPlacementCount: 2,
  currentSem: 7,
  isSaving: false,
  onLoadDefaultDraft: vi.fn(),
  onClearDraft: vi.fn(),
  onResetAll: vi.fn(),
};

describe('PlanResetMenu', () => {
  it('offers Load Sem N, Clear Draft and Reset all changes from the ↺ icon', async () => {
    const props = { ...base, onLoadDefaultDraft: vi.fn(), onClearDraft: vi.fn(), onResetAll: vi.fn() };
    render(<PlanResetMenu {...props} />);

    await userEvent.click(screen.getByRole('button', { name: 'Reset plan' }));
    expect(screen.getAllByRole('menuitem')).toHaveLength(3);
    await userEvent.click(screen.getByRole('menuitem', { name: /Load Sem 7/ }));
    expect(props.onLoadDefaultDraft).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Reset plan' }));
    await userEvent.click(screen.getByRole('menuitem', { name: /Clear Draft/ }));
    expect(props.onClearDraft).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Reset plan' }));
    await userEvent.click(screen.getByRole('menuitem', { name: /Reset all changes/ }));
    expect(props.onResetAll).toHaveBeenCalled();
  });

  it('disables what has nothing to do, and the icon when nothing does', async () => {
    const { rerender } = render(<PlanResetMenu {...base} placementCount={0} draftPlacementCount={0} />);
    await userEvent.click(screen.getByRole('button', { name: 'Reset plan' }));
    expect(screen.getByRole('menuitem', { name: /Reset all changes/ })).toBeDisabled();
    expect(screen.getByRole('menuitem', { name: /Load Sem 7/ })).toBeDisabled();
    expect(screen.getByRole('menuitem', { name: /Clear Draft/ })).toBeEnabled();

    rerender(<PlanResetMenu {...base} placementCount={0} draftCount={0} draftPlacementCount={0} />);
    expect(screen.getByRole('button', { name: 'Reset plan (nothing to reset)' })).toBeDisabled();
  });

  it('spins while the plan is saving', () => {
    render(<PlanResetMenu {...base} isSaving />);
    expect(screen.getByRole('button', { name: 'Saving your plan' })).toBeDisabled();
  });
});
