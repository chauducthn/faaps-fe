// Student booking page. Advisors in the student's major group come first; opened from a ticket
// (?advisingRequestId=<id>) the new appointment is linked to that ticket.
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Robot as BotMessageSquare,
  CalendarDot as CalendarClock,
  LinkSimple,
  PaperPlaneTilt as Send,
} from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { AdvisorPicker } from '../../appointment/components/AdvisorPicker';
import { DateSelector } from '../../appointment/components/DateSelector';
import { TimeSlotPicker } from '../../appointment/components/TimeSlotPicker';
import { ConsultationModePicker, type ConsultationMode } from '../../appointment/components/ConsultationModePicker';
import { useAvailableSlots } from '../../appointment/hooks/queries/useAppointmentQueries';
import { useBookAppointmentMutation } from '../../appointment/hooks/mutations/useAppointmentMutations';
import { formatColumnDay, formatIsoTime, toDateKey } from '../../../shared/lib/appointmentDate';
import { useAuth } from '../../auth/stores/useAuth';
import { appointmentService } from '../../appointment/services/appointmentService';
import { StudentAppointments } from '../components/StudentAppointments';
import { BookingAgendaField, draftAgenda } from '../components/BookingAgendaField';
import { BookingSummaryHeader } from '../components/BookingSummaryHeader';
import { useMyProgress } from '../hooks/queries/useStudentQueries';
import { useBookingAdvisor } from '../hooks/useBookingAdvisor';
import { advisingRequestIdFromParams } from '../../advising/utils/appointmentLink';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { StudentPageHeader } from '@/shared/components/learning/StudentPageHeader';
import { useAdvisorDrawer } from '@/modules/ai/stores/useAdvisorDrawer';
import {
  studentPrimaryButtonClass,
  studentSecondaryButtonClass,
  studentWorkspaceClass,
  studentWorkspaceGridClass,
} from '@/shared/components/learning/studentStyles';
import { cn } from '@/shared/lib/utils';

const MAX_REASON = 500;

export default function BookAppointment() {
  const openAdvisor = useAdvisorDrawer((state) => state.setOpen);
  const user = useAuth((s) => s.user);
  const [searchParams] = useSearchParams();
  const advisingRequestId = advisingRequestIdFromParams(searchParams);
  const [date, setDate] = useState(toDateKey(new Date()));
  const [slot, setSlot] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [consultationMode, setConsultationMode] = useState<ConsultationMode>('CHAT');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [touched, setTouched] = useState(false);

  const booking = useBookingAdvisor(date);
  const { advisorId } = booking;
  const progressQuery = useMyProgress();

  const slotsQuery = useAvailableSlots(date, advisorId ?? undefined);
  const bookMutation = useBookAppointmentMutation();
  const appointments = useQuery({
    queryKey: ['appointments', 'student'],
    queryFn: appointmentService.getStudentAppointments,
  });

  const reasonMissing = touched && reason.trim().length === 0;
  const canSubmit =
    !!slot && reason.trim().length > 0 && (consultationMode !== 'OFFLINE' || preferredLocation.trim().length > 0)
    && !bookMutation.isPending && (!!advisorId || booking.listUnavailable);

  const suggestAgendaWithAi = () => {
    setReason(draftAgenda(progressQuery.data).slice(0, MAX_REASON));
    setTouched(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!slot || reason.trim().length === 0) return;
    bookMutation.mutate(
      {
        ...(advisorId ? { advisorId } : {}),
        startTime: slot,
        reason: reason.trim(),
        consultationMode,
        ...(consultationMode === 'OFFLINE' ? { preferredLocation: preferredLocation.trim() } : {}),
        ...(advisingRequestId ? { advisingRequestId } : {}),
      },
      {
        onSuccess: () => {
          setReason('');
          setPreferredLocation('');
          setSlot(null);
          setTouched(false);
        },
      },
    );
  };

  const selectedSlot = slotsQuery.data?.find((s) => s.startTime === slot);
  const slotEnd = selectedSlot ? formatIsoTime(selectedSlot.endTime) : null;

  return (
    <div className={studentWorkspaceClass}>
      <StudentPageHeader
        eyebrow="AI & Advising"
        title="Book an Advisor Appointment"
        description={`Pick an advisor, a day and a free slot, then tell them what you want to discuss.${user?.fullName ? ` Booking as ${user.fullName}.` : ''}`}
        actions={
          <button type="button" onClick={() => openAdvisor(true)} className={studentSecondaryButtonClass}>
            <BotMessageSquare className="size-4" aria-hidden />
            Ask AI Advisor first
          </button>
        }
      />

      {advisingRequestId && (
        <InlineAlert tone="info" role="status">
          <span className="flex items-start gap-2">
            <LinkSimple className="mt-0.5 size-4 shrink-0" aria-hidden />
            This appointment will be linked to your advising request, so your advisor sees the same context.
          </span>
        </InlineAlert>
      )}

      {/*
        lg: [advisors / schedule] | booking — xl: advisors | schedule | booking.
        Every column scrolls on its own, so the page never grows past the viewport.
      */}
      <div
        className={cn(
          studentWorkspaceGridClass,
          'lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_minmax(0,1fr)]',
          'xl:grid-cols-[280px_minmax(0,1fr)_340px] xl:grid-rows-[minmax(0,1fr)]',
        )}
      >
        <div className="flex min-h-0 flex-col lg:col-start-1 lg:row-start-1 lg:max-h-56 xl:max-h-none">
          {booking.listUnavailable ? (
            <div className="rounded-lg border border-line bg-white px-4 py-3.5 text-[13px] font-medium text-ink-muted shadow-2xs">
              Choosing a specific advisor is unavailable right now — your request goes to your assigned advisor.
            </div>
          ) : (
            <AdvisorPicker
              className="max-h-80 lg:max-h-none lg:flex-1"
              advisors={booking.advisors}
              value={advisorId}
              onChange={(next) => {
                booking.pick(next);
                setSlot(null);
              }}
              slotCounts={booking.slotCounts}
              isLoading={booking.advisorsQuery.isLoading}
              isError={booking.advisorsQuery.isError}
              onRetry={() => void booking.advisorsQuery.refetch()}
            />
          )}
        </div>

        <div className="flex min-h-0 flex-col gap-4 lg:col-start-1 lg:row-start-2 xl:col-start-2 xl:row-start-1">
          <DateSelector
            value={date}
            onChange={(next) => {
              setDate(next);
              setSlot(null);
            }}
            advisorId={advisorId}
          />
          <TimeSlotPicker
            className="min-h-48 lg:flex-1"
            slots={slotsQuery.data ?? []}
            value={slot}
            onChange={setSlot}
            isLoading={slotsQuery.isLoading}
            isError={slotsQuery.isError}
            onRetry={() => slotsQuery.refetch()}
          />
        </div>

        <div className="flex min-h-0 flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-3 xl:row-span-1">
          <form
            onSubmit={handleSubmit}
            className="flex shrink-0 flex-col gap-3 rounded-lg border border-line bg-white p-4 shadow-2xs"
          >
            <BookingSummaryHeader
              advisorName={booking.advisorName}
              dateLabel={formatColumnDay(new Date(`${date}T00:00:00`))}
              timeLabel={slot ? `${formatIsoTime(slot)}${slotEnd ? ` – ${slotEnd}` : ''}` : 'Not selected'}
            />

            <ConsultationModePicker
              value={consultationMode}
              onChange={setConsultationMode}
              location={preferredLocation}
              onLocationChange={setPreferredLocation}
            />

            <BookingAgendaField
              value={reason}
              maxLength={MAX_REASON}
              missing={reasonMissing}
              onChange={setReason}
              onBlur={() => setTouched(true)}
              onSuggest={suggestAgendaWithAi}
              rows={4}
            />

            <button type="submit" disabled={!canSubmit} className={studentPrimaryButtonClass}>
              {bookMutation.isPending ? (
                <CalendarClock className="size-4 animate-pulse" aria-hidden />
              ) : (
                <Send className="size-4" aria-hidden />
              )}
              {bookMutation.isPending ? 'Sending request...' : 'Request appointment'}
            </button>
          </form>

          <StudentAppointments
            className="min-h-64 lg:flex-1"
            appointments={appointments.data}
            isLoading={appointments.isLoading}
            isError={appointments.isError}
            onRetry={() => appointments.refetch()}
          />
        </div>
      </div>
    </div>
  );
}
