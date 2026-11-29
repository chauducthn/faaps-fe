import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StudyPlansHeader } from './StudyPlansHeader';

const counts = {
  total: 10,
  submitted: 2,
  approved: 3,
  needsRevision: 1,
  rejected: 4,
};

describe('StudyPlansHeader', () => {
  it('offers one tab per plan status, including the rejected plans', () => {
    render(
      <StudyPlansHeader
        counts={counts}
        countsLoading={false}
        countsFailed={false}
        status="SUBMITTED"
        onStatusChange={() => {}}
      />,
    );

    for (const label of ['Submitted', 'Approved', 'Needs revision', 'Rejected']) {
      expect(screen.getByRole('tab', { name: new RegExp(label, 'i') })).toBeInTheDocument();
    }
  });

  it('marks the active status tab as selected', () => {
    render(
      <StudyPlansHeader
        counts={counts}
        countsLoading={false}
        countsFailed={false}
        status="REJECTED"
        onStatusChange={() => {}}
      />,
    );

    expect(screen.getByRole('tab', { name: /Rejected/i })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /Submitted/i })).toHaveAttribute('aria-selected', 'false');
  });

  it('switches the filter when a status tab is clicked', async () => {
    const onStatusChange = vi.fn();
    render(
      <StudyPlansHeader
        counts={counts}
        countsLoading={false}
        countsFailed={false}
        status="SUBMITTED"
        onStatusChange={onStatusChange}
      />,
    );

    await userEvent.click(screen.getByRole('tab', { name: /Rejected/i }));
    expect(onStatusChange).toHaveBeenCalledWith('REJECTED');
  });

  it('switches the filter when the rejected stat tile is clicked', async () => {
    const onStatusChange = vi.fn();
    render(
      <StudyPlansHeader
        counts={counts}
        countsLoading={false}
        countsFailed={false}
        status="SUBMITTED"
        onStatusChange={onStatusChange}
      />,
    );

    const tile = screen.getByText('Rejected', { selector: 'p' });
    await userEvent.click(tile);
    expect(onStatusChange).toHaveBeenCalledWith('REJECTED');
  });
});
