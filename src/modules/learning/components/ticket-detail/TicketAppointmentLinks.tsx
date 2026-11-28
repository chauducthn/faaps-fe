// Ticket to appointment link: a "booked" card once an appointment exists, otherwise a booking shortcut.

import { Link } from 'react-router';
import { CalendarCheck, CalendarPlus } from '@phosphor-icons/react';
import { STUDENT_APPOINTMENTS_PATH } from '../../../advising/utils/appointmentLink';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { studentPrimaryButtonClass } from '@/shared/components/learning/studentStyles';

interface TicketAppointmentLinksProps {
  hasLinkedAppointment: boolean;
  /** Booking URL carrying the ticket id; null when booking is not offered. */
  bookingLink: string | null;
}

export function TicketAppointmentLinks({ hasLinkedAppointment, bookingLink }: TicketAppointmentLinksProps) {
  if (hasLinkedAppointment) {
    return (
      <InlineAlert tone="success" title="Appointment booked" role="status">
        <span className="block">
          A session for this request is scheduled. You can view or reschedule it on the Appointments page.
        </span>
        <Link
          to={STUDENT_APPOINTMENTS_PATH}
          className="mt-2 inline-block font-semibold underline underline-offset-2"
        >
          Go to Appointments
        </Link>
      </InlineAlert>
    );
  }
  if (!bookingLink) return null;
  return (
    <section className="rounded-md border border-line bg-surface-page p-3.5">
      <p className="text-sm font-semibold text-ink-primary">Need a face-to-face session?</p>
      <p className="mt-1 text-[13px] text-ink-muted">
        Book an appointment for this request — it will be linked to the ticket so your advisor sees the same
        context.
      </p>
      <Link to={bookingLink} className={`${studentPrimaryButtonClass} mt-2.5`}>
        <CalendarPlus className="size-4" aria-hidden />
        Book Appointment
      </Link>
    </section>
  );
}
