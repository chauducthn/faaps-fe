import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AdvisingRequest } from '../../../advising/types/advising';
import { RequestBoard } from './RequestBoard';
import { groupByColumn } from './requestBoardModel';

const REQUEST_TYPE: AdvisingRequest['requestType'] = 'ACADEMIC_GUIDANCE';

function ticket(id: string, title: string, status: AdvisingRequest['status']): AdvisingRequest {
  const claimed = status !== 'PENDING';
  return {
    id,
    studentId: 'stu-1',
    studentName: 'Pham Minh Nhat',
    studentCode: 'SE182965',
    advisorId: claimed ? 'adv-1' : null,
    advisorName: claimed ? 'Do Van Mai' : null,
    studyPlanId: null,
    requestType: REQUEST_TYPE,
    title,
    description: `${title} details`,
    status,
    resolvedAt: null,
    resolutionSummary: null,
    createdAt: '2026-12-02T08:00:00Z',
    updatedAt: '2026-12-02T08:00:00Z',
  };
}

const tickets = [
  ticket('t1', 'demo2', 'PENDING'),
  ticket('t2', 'Plan review', 'IN_PROGRESS'),
  ticket('t3', 'Old question', 'RESOLVED'),
  ticket('t4', 'Withdrawn', 'CANCELLED'),
];

describe('RequestBoard', () => {
  it('shows every ticket under All with per-status counts', () => {
    render(<RequestBoard grouped={groupByColumn(tickets)} onOpen={vi.fn()} />);

    expect(screen.getByRole('tab', { name: /All\s*4/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /Pending\s*1/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /In Progress\s*1/ })).toBeInTheDocument();
    // Cancelled tickets are closed too, so they count under Resolved.
    expect(screen.getByRole('tab', { name: /Resolved\s*2/ })).toBeInTheDocument();
    for (const title of ['demo2', 'Plan review', 'Old question', 'Withdrawn']) {
      expect(screen.getByText(title)).toBeInTheDocument();
    }
  });

  it('filters by status and opens a ticket on click', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<RequestBoard grouped={groupByColumn(tickets)} onOpen={onOpen} />);

    await user.click(screen.getByRole('tab', { name: /In Progress/ }));

    expect(screen.getByText('An advisor is reviewing your ticket')).toBeInTheDocument();
    expect(screen.getByText('Plan review')).toBeInTheDocument();
    expect(screen.queryByText('demo2')).not.toBeInTheDocument();

    await user.click(screen.getByText('Plan review'));
    expect(onOpen).toHaveBeenCalledWith('t2');
  });

  it('shows a compact empty state for an empty filter and for no tickets at all', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<RequestBoard grouped={groupByColumn([tickets[0]])} onOpen={vi.fn()} />);

    await user.click(screen.getByRole('tab', { name: /Resolved/ }));
    expect(screen.getByText('Finished requests are archived here.')).toBeInTheDocument();

    rerender(<RequestBoard grouped={groupByColumn([])} onOpen={vi.fn()} />);
    await user.click(screen.getByRole('tab', { name: /All/ }));
    expect(screen.getByText('No requests yet')).toBeInTheDocument();
  });
});
