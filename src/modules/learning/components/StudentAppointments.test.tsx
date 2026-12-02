import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { BookedAppointment } from '../../appointment/types/appointment';
import { StudentAppointments } from './StudentAppointments';

vi.mock('./StudentAppointmentModals', () => ({
  CancelAppointmentModal: ({ item }: { item: BookedAppointment | null }) =>
    item ? <div data-testid="cancel-modal">Cancel {item.id}</div> : null,
  RescheduleAppointmentModal: ({ item }: { item: BookedAppointment | null }) =>
    item ? <div data-testid="reschedule-modal">Reschedule {item.id}</div> : null,
}));

vi.mock('./DeleteHistoryAppointmentsModal', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./DeleteHistoryAppointmentsModal')>();
  return {
    ...actual,
    DeleteHistoryAppointmentsModal: ({
      ids,
      onDeleted,
    }: {
      ids: string[];
      onClose: () => void;
      onDeleted: (deletedIds: string[]) => void;
    }) =>
      ids.length > 0 ? (
        <div data-testid="delete-history-modal">
          <span>Delete {ids.join(',')}</span>
          <button type="button" onClick={() => onDeleted(ids)}>
            Confirm mock delete
          </button>
        </div>
      ) : null,
  };
});

const futureIso = (offsetHours: number) => new Date(Date.now() + offsetHours * 3600_000).toISOString();

const upcomingItem: BookedAppointment = {
  id: 'appt-1',
  studentId: 'stu-1',
  studentName: 'Nguyen Van A',
  studentCode: 'SE190001',
  advisorId: 'adv-1',
  advisorName: 'Do Van Mai',
  startTime: futureIso(2),
  endTime: futureIso(3.5),
  reason: 'Discuss semester plan',
  status: 'PENDING',
  decisionNote: null,
  consultationSummary: null,
  createdAt: futureIso(-1),
  consultationMode: 'CHAT',
};

const pastItem: BookedAppointment = {
  ...upcomingItem,
  id: 'appt-2',
  advisorName: 'Tran Thi B',
  startTime: futureIso(-48),
  endTime: futureIso(-47),
  reason: 'Previous review',
  status: 'COMPLETED',
  consultationMode: 'MEET',
};

function renderList(props: Partial<Parameters<typeof StudentAppointments>[0]> = {}) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <StudentAppointments
        appointments={[upcomingItem, pastItem]}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onViewDetails={vi.fn()}
        {...props}
      />
    </QueryClientProvider>,
  );
}

describe('StudentAppointments', () => {
  it('opens details when clicking the card directly without triggering details on Reschedule or Cancel', async () => {
    const user = userEvent.setup();
    const onViewDetails = vi.fn();
    renderList({ onViewDetails });

    expect(screen.getByText('Do Van Mai')).toBeInTheDocument();
    expect(screen.getByText('Chat')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Discuss semester plan')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /view details/i })).not.toBeInTheDocument();

    await user.click(screen.getByText('Do Van Mai'));
    expect(onViewDetails).toHaveBeenCalledTimes(1);
    expect(onViewDetails).toHaveBeenCalledWith(upcomingItem);

    // Both actions sit behind one "more" menu; neither opening it nor picking an item opens the details.
    await user.click(screen.getByRole('button', { name: 'Appointment actions' }));
    expect(onViewDetails).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('menuitem', { name: 'Reschedule' }));
    expect(screen.getByTestId('reschedule-modal')).toHaveTextContent('Reschedule appt-1');
    expect(onViewDetails).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Appointment actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Cancel appointment' }));
    expect(screen.getByTestId('cancel-modal')).toHaveTextContent('Cancel appt-1');
    expect(onViewDetails).toHaveBeenCalledTimes(1);
  });

  it('hides Cancel once the advisor has accepted, but keeps Reschedule', async () => {
    const user = userEvent.setup();
    renderList({ appointments: [{ ...upcomingItem, status: 'ACCEPTED' }] });

    await user.click(screen.getByRole('button', { name: 'Appointment actions' }));

    expect(screen.getByRole('menuitem', { name: 'Reschedule' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Cancel appointment' })).not.toBeInTheDocument();
  });

  it('switches to History tab, hides open-only actions, and opens details on card click', async () => {
    const user = userEvent.setup();
    const onViewDetails = vi.fn();
    renderList({ onViewDetails });

    await user.click(screen.getByRole('tab', { name: /History \(1\)/i }));

    expect(screen.getByText('Tran Thi B')).toBeInTheDocument();
    expect(screen.getByText('Meet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Appointment actions' })).not.toBeInTheDocument();

    await user.click(screen.getByText('Tran Thi B'));
    expect(onViewDetails).toHaveBeenCalledWith(pastItem);
  });

  it('supports bulk selection and deletion of history appointments', async () => {
    const user = userEvent.setup();
    const onViewDetails = vi.fn();
    const onDeletedAppointments = vi.fn();
    const secondPast: BookedAppointment = {
      ...pastItem,
      id: 'appt-3',
      advisorName: 'Le Van C',
      startTime: futureIso(-72),
      endTime: futureIso(-71),
    };
    renderList({
      appointments: [upcomingItem, pastItem, secondPast],
      onViewDetails,
      onDeletedAppointments,
    });

    await user.click(screen.getByRole('tab', { name: /History \(2\)/i }));
    // The bulk toolbar is always visible in History; there is no separate selection mode.
    expect(screen.queryByRole('button', { name: /select to delete/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Delete \(0\)/i })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();

    // The checkbox selects; the card body still opens details.
    await user.click(screen.getByLabelText('Select appointment with Tran Thi B'));
    expect(onViewDetails).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Delete \(1\)/i })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('button', { name: /Delete \(0\)/i })).toBeDisabled();

    await user.click(screen.getByText('Tran Thi B'));
    expect(onViewDetails).toHaveBeenCalledWith(pastItem);

    await user.click(screen.getByLabelText(/select all/i));
    expect(screen.getByRole('button', { name: /Delete \(2\)/i })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: /Delete \(2\)/i }));
    expect(screen.getByTestId('delete-history-modal')).toHaveTextContent('Delete appt-2,appt-3');

    await user.click(screen.getByRole('button', { name: 'Confirm mock delete' }));
    expect(onDeletedAppointments).toHaveBeenCalledWith(['appt-2', 'appt-3']);
  });

  it('renders error and empty states cleanly', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = renderList({ isError: true, onRetry });

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();

    rerender(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <StudentAppointments
          appointments={[]}
          isLoading={false}
          isError={false}
          onRetry={onRetry}
          onViewDetails={vi.fn()}
        />
      </QueryClientProvider>,
    );
    expect(screen.getByText(/no upcoming appointments/i)).toBeInTheDocument();
  });
});
