// Student booking page. Advisors in the student's major group come first; opened from a ticket
// (?advisingRequestId=<id>) the new appointment is linked to that ticket.
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { ArrowLeft, ArrowRight, CalendarDot as CalendarClock, LinkSimple, PaperPlaneTilt as Send } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { AdvisorPicker } from '../../appointment/components/AdvisorPicker';
import { DateSelector } from '../../appointment/components/DateSelector';
import { TimeSlotPicker } from '../../appointment/components/TimeSlotPicker';
import { ConsultationModePicker, type ConsultationMode } from '../../appointment/components/ConsultationModePicker';
import { useAvailableSlots } from '../../appointment/hooks/queries/useAppointmentQueries';
import { useBookAppointmentMutation } from '../../appointment/hooks/mutations/useAppointmentMutations';
import { formatColumnDay, formatIsoTime, toDateKey } from '../../../shared/lib/appointmentDate';
import { appointmentService } from '../../appointment/services/appointmentService';
import { StudentAppointments } from '../components/StudentAppointments';
import { BookingAgendaField, draftAgenda } from '../components/BookingAgendaField';
import { BookingSummaryHeader } from '../components/BookingSummaryHeader';
import { useMyProgress } from '../hooks/queries/useStudentQueries';
import { useBookingAdvisor } from '../hooks/useBookingAdvisor';
import { advisingRequestIdFromParams } from '../../advising/utils/appointmentLink';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import {
  studentPaneClass,
  studentPaneScrollClass,
  studentPrimaryButtonClass,
  studentSecondaryButtonClass,
} from '@/shared/components/learning/studentStyles';
import { cn } from '@/shared/lib/utils';

const MAX_REASON = 500;

export default function BookAppointment() {
  const [searchParams] = useSearchParams();
  const advisingRequestId = advisingRequestIdFromParams(searchParams);
  const [date, setDate] = useState(toDateKey(new Date()));
  const [slot, setSlot] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [consultationMode, setConsultationMode] = useState<ConsultationMode>('CHAT');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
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

  const stepOneReady = consultationMode !== 'OFFLINE' || preferredLocation.trim().length > 0;
  const reasonMissing = touched && reason.trim().length === 0;
  const canSubmit =
    !!slot && reason.trim().length > 0 && stepOneReady && !bookMutation.isPending && (!!advisorId || booking.listUnavailable);

  const suggestAgendaWithAi = () => {
    setReason(draftAgenda(progressQuery.data).slice(0, MAX_REASON));
    setTouched(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (stepOneReady) setStep(2);
      return;
    }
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
          setStep(1);
        },
      },
    );
  };

  const selectedSlot = slotsQuery.data?.find((s) => s.startTime === slot);
  const slotEnd = selectedSlot ? formatIsoTime(selectedSlot.endTime) : null;

  return (
    <div className="flex w-full flex-col gap-4">
      {advisingRequestId && (
        <InlineAlert tone="info" role="status">
          <span className="flex items-start gap-2">
            <LinkSimple className="mt-0.5 size-4 shrink-0" aria-hidden />
            This appointment will be linked to your advising request, so your advisor sees the same context.
          </span>
        </InlineAlert>
      )}

      <div className="admin-fill">
        <div
          className={cn(
            'grid min-h-0 flex-1 gap-4',
            'lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]',
            'xl:grid-cols-[250px_minmax(0,1fr)_360px] xl:grid-rows-[minmax(0,1fr)]',
            '2xl:grid-cols-[280px_minmax(0,1fr)_380px] 2xl:grid-rows-[minmax(0,1fr)]',
          )}
        >
          <div className="flex min-h-0 flex-col lg:col-start-1 lg:row-start-1">
            {booking.listUnavailable ? (
              <div className="rounded-lg border border-line bg-white p-4 text-[13px] font-medium text-ink-muted shadow-2xs">
                Choosing a specific advisor is unavailable right now — your request goes to your assigned advisor.
              </div>
            ) : (
              <AdvisorPicker
                className="max-h-80 lg:max-h-none lg:flex-1"
                advisors={booking.advisors}
                value={advisorId}
                onChange={(next) => { booking.pick(next); setSlot(null); }}
                slotCounts={booking.slotCounts}
                isLoading={booking.advisorsQuery.isLoading}
                isError={booking.advisorsQuery.isError}
                onRetry={() => void booking.advisorsQuery.refetch()}
              />
            )}
          </div>

          <div className="flex min-h-0 flex-col gap-4 lg:col-start-1 lg:row-start-2 xl:col-start-2 xl:row-start-1">
            <div className="shrink-0">
              <DateSelector value={date} onChange={(next) => { setDate(next); setSlot(null); }} advisorId={advisorId} />
            </div>
            <TimeSlotPicker
              className="min-h-40 lg:min-h-0 lg:flex-1"
              slots={slotsQuery.data ?? []}
              value={slot}
              onChange={setSlot}
              isLoading={slotsQuery.isLoading}
              isError={slotsQuery.isError}
              onRetry={() => slotsQuery.refetch()}
            />
          </div>

          <div className="flex min-h-0 flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-3 xl:row-span-1">
            <form onSubmit={handleSubmit} className={cn(studentPaneClass, 'shrink-0')}>
              <div className={cn(studentPaneScrollClass, 'flex flex-col gap-2.5 px-4 pt-3.5 pb-3')}>
                <BookingSummaryHeader
                  advisorName={booking.advisorName}
                  dateLabel={formatColumnDay(new Date(`${date}T00:00:00`))}
                  timeLabel={slot ? `${formatIsoTime(slot)}${slotEnd ? ` – ${slotEnd}` : ''}` : 'Not selected'}
                />

                <div className="grid grid-cols-2 gap-1 rounded-md border border-line bg-surface-page p-0.5" role="tablist">
                  {([
                    [1, '1. Meeting mode'],
                    [2, '2. Agenda'],
                  ] as const).map(([num, label]) => (
                    <button
                      key={num}
                      type="button"
                      role="tab"
                      aria-selected={step === num}
                      disabled={num === 2 && !stepOneReady}
                      onClick={() => setStep(num)}
                      className={cn(
                        'h-7 rounded-sm text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                        step === num ? 'bg-white text-brand-ink shadow-2xs ring-1 ring-line' : 'text-ink-muted hover:text-ink-primary',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="h-[6.75rem] overflow-y-auto overscroll-contain">
                  {step === 1 ? (
                    <ConsultationModePicker
                      value={consultationMode}
                      onChange={setConsultationMode}
                      location={preferredLocation}
                      onLocationChange={setPreferredLocation}
                    />
                  ) : (
                    <BookingAgendaField
                      value={reason}
                      maxLength={MAX_REASON}
                      missing={reasonMissing}
                      onChange={setReason}
                      onBlur={() => setTouched(true)}
                      onSuggest={suggestAgendaWithAi}
                      rows={2}
                    />
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 border-t border-line-soft bg-white px-4 py-2.5">
                {step === 1 ? (
                  <button
                    type="button"
                    disabled={!stepOneReady}
                    onClick={() => setStep(2)}
                    className={cn(studentPrimaryButtonClass, 'w-full')}
                  >
                    Next: Consultation agenda
                    <ArrowRight className="size-4" aria-hidden />
                  </button>
                ) : (
                  <>
                    <button type="button" onClick={() => setStep(1)} className={studentSecondaryButtonClass}>
                      <ArrowLeft className="size-4" aria-hidden />
                      Back
                    </button>
                    <button type="submit" disabled={!canSubmit} className={cn(studentPrimaryButtonClass, 'flex-1')}>
                      {bookMutation.isPending ? (
                        <CalendarClock className="size-4 motion-safe:animate-pulse" aria-hidden />
                      ) : (
                        <Send className="size-4" aria-hidden />
                      )}
                      {bookMutation.isPending ? 'Sending...' : 'Request appointment'}
                    </button>
                  </>
                )}
              </div>
            </form>

            <StudentAppointments
              className="min-h-44 lg:min-h-0 lg:flex-1"
              appointments={appointments.data}
              isLoading={appointments.isLoading}
              isError={appointments.isError}
              onRetry={() => appointments.refetch()}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
