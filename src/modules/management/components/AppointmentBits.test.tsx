import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppointmentStatusBadge, statusMetaOf } from './AppointmentBits';
import type { AppointmentStatus } from '../types/admin';

describe('AppointmentStatusBadge', () => {
  it.each(['PENDING', 'ACCEPTED', 'REJECTED', 'AWAITING_REPORT'] as const)(
    'renders the %s status the booking flow produces',
    (status) => {
      render(<AppointmentStatusBadge status={status} />);
      expect(screen.getByText(statusMetaOf(status).label)).toBeInTheDocument();
    },
  );

  it('shows an unknown status by name instead of crashing', () => {
    render(<AppointmentStatusBadge status={'SOMETHING_NEW' as AppointmentStatus} />);
    expect(screen.getByText('something new')).toBeInTheDocument();
  });
});
