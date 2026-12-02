import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { MonthUpNextList, pickUpNext } from './MonthUpNextList';

const NOW_MS = new Date('2026-12-02T12:00:00').getTime();

const make = (id: string, overrides: Partial<AdvisorAppointment> = {}): AdvisorAppointment => ({
  id,
  studentId: `stu-${id}`,
  studentName: `Student ${id}`,
  studentCode: null,
  startTime: '2026-12-03T09:00:00',
  endTime: '2026-12-03T09:30:00',
  reason: `Agenda ${id}`,
  status: 'ACCEPTED',
  decisionNote: null,
  consultationSummary: null,
  createdAt: '2026-12-01T08:00:00',
  consultationMode: 'CHAT',
  ...overrides,
});

describe('pickUpNext', () => {
  it('keeps only open sessions that have not ended, soonest first, capped at the limit', () => {
    const byDay = new Map<string, AdvisorAppointment[]>([
      [
        '2026-12-02',
        [
          make('ended', { startTime: '2026-12-02T10:00:00', endTime: '2026-12-02T10:30:00' }),
          make('ongoing', { startTime: '2026-12-02T11:50:00', endTime: '2026-12-02T12:20:00' }),
        ],
      ],
      [
        '2026-12-03',
        [
          make('late', { startTime: '2026-12-03T15:00:00', endTime: '2026-12-03T15:30:00' }),
          make('pending', { status: 'PENDING' }),
          make('done', { status: 'COMPLETED' }),
          make('rejected', { status: 'REJECTED' }),
        ],
      ],
      ['2026-12-04', [make('far', { startTime: '2026-12-04T09:00:00', endTime: '2026-12-04T09:30:00' })]],
    ]);

    expect(pickUpNext(byDay, NOW_MS).map((item) => item.id)).toEqual(['ongoing', 'pending', 'late']);
    expect(pickUpNext(byDay, NOW_MS, 10).map((item) => item.id)).toEqual(['ongoing', 'pending', 'late', 'far']);
  });

  it('returns an empty list for an empty month or invalid end times', () => {
    expect(pickUpNext(new Map(), NOW_MS)).toEqual([]);
    expect(pickUpNext(new Map([['k', [make('bad', { endTime: 'not-a-date' })]]]), NOW_MS)).toEqual([]);
  });
});

describe('MonthUpNextList', () => {
  it('renders sessions and forwards the clicked appointment', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const item = make('a', { status: 'PENDING' });
    render(<MonthUpNextList items={[item]} isLoading={false} onSelect={onSelect} />);

    expect(screen.getByText('Student a')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Student a/ }));
    expect(onSelect).toHaveBeenCalledWith(item);
  });

  it('shows an empty state when nothing is coming up', () => {
    render(<MonthUpNextList items={[]} isLoading={false} onSelect={vi.fn()} />);
    expect(screen.getByText(/no upcoming sessions left this month/i)).toBeInTheDocument();
  });
});
