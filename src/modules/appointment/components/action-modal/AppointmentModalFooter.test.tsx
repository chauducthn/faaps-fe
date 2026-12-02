import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppointmentModalFooter } from './AppointmentModalFooter';

const minutesFromNow = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

function renderFooter(status: string, startInMinutes: number, endInMinutes: number) {
  render(
    <AppointmentModalFooter
      status={status}
      startTime={minutesFromNow(startInMinutes)}
      endTime={minutesFromNow(endInMinutes)}
      mode="idle"
      isUpdating={false}
      isCancelling={false}
      onBack={vi.fn()}
      onEnterMode={vi.fn()}
      onAccept={vi.fn()}
      onReject={vi.fn()}
      onCancel={vi.fn()}
      onNoShow={vi.fn()}
      onOpenReport={vi.fn()}
    />,
  );
}

describe('AppointmentModalFooter', () => {
  it('offers cancelling an accepted appointment only before it starts', () => {
    renderFooter('ACCEPTED', 60, 90);
    expect(screen.getByRole('button', { name: /cancel appointment/i })).toBeInTheDocument();
  });

  it('hides cancelling once the session has started and explains why', () => {
    renderFooter('ACCEPTED', -10, 20);
    expect(screen.queryByRole('button', { name: /cancel appointment/i })).not.toBeInTheDocument();
    expect(screen.getByText(/session in progress/i)).toBeInTheDocument();
  });

  it('offers no-show but not cancel after the slot ended', () => {
    renderFooter('ACCEPTED', -40, -10);
    expect(screen.queryByRole('button', { name: /cancel appointment/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /no-show/i })).toBeInTheDocument();
  });

  it('sends the advisor to the report tab for a session awaiting its report', () => {
    renderFooter('AWAITING_REPORT', -40, -10);
    expect(screen.getByRole('button', { name: /write report/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit summary|confirm completion/i })).not.toBeInTheDocument();
  });
});
