// Optional link back to the advising request ticket that an appointment was booked from.

import { Link } from 'react-router';
import { ArrowSquareOut } from '@phosphor-icons/react';
import { advisorRequestLink } from '../../../advising/utils/ticketLink';
import type { AdvisorAppointment } from '../../types/appointment';

export function AppointmentContextLinks({ appointment }: { appointment: AdvisorAppointment }) {
  if (!appointment.advisingRequestId) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-white px-4 py-3">
      <span className="text-xs font-medium text-ink-secondary">Booked from an advising request</span>
      <Link
        to={advisorRequestLink(appointment.advisingRequestId)}
        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
      >
        Open advising request <ArrowSquareOut className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}
