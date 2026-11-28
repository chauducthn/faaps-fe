// Solid brand hero header for the advisor appointment action modal.

import { CalendarBlank as CalendarDays, Clock } from '@phosphor-icons/react';
import { formatIsoDay, formatIsoTime } from '../../../../shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../../types/appointment';
import { BookingStatusBadge } from '../AppointmentBits';
import { initialsOf } from './types';

interface AppointmentModalHeroProps {
  appointment: AdvisorAppointment;
}

export function AppointmentModalHero({ appointment }: AppointmentModalHeroProps) {
  return (
    <div className="relative overflow-hidden bg-brand px-6 pb-5 pt-6 text-white">
      <div className="relative flex flex-wrap items-center gap-4">
        <span className="flex size-14 items-center justify-center rounded-lg bg-white/95 text-lg font-semibold text-brand shadow-2xs">
          {initialsOf(appointment.studentName)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
            Appointment · {appointment.studentCode ?? '—'}
          </p>
          <h2 className="mt-0.5 truncate text-xl font-semibold tracking-tight">{appointment.studentName}</h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-white/90">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" aria-hidden />
              {formatIsoDay(appointment.startTime)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden />
              {formatIsoTime(appointment.startTime)} – {formatIsoTime(appointment.endTime)}
            </span>
          </p>
        </div>
        <BookingStatusBadge status={appointment.status} />
      </div>
    </div>
  );
}
