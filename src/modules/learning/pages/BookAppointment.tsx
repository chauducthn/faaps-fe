// Student booking page. Advisors in the student's major group come first; opened from a ticket
// (?advisingRequestId=<id>) the new appointment is linked to that ticket.
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { CalendarDot as CalendarClock, LinkSimple, PaperPlaneTilt as Send } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AdvisorPicker } from '../../appointment/components/AdvisorPicker';
import { DateSelector } from '../../appointment/components/DateSelector';
import { TimeSlotPicker } from '../../appointment/components/TimeSlotPicker';
import { ConsultationModePicker, type ConsultationMode } from '../../appointment/components/ConsultationModePicker';
import { EMPTY_TIME_WINDOW, MAX_CONTIGUOUS_SLOTS, filterSlotsByWindow, toggleContiguousSlot, type TimeWindow } from '../../appointment/utils/slotFilter';
import { useAvailableSlots } from '../../appointment/hooks/queries/useAppointmentQueries';
import { useBookAppointmentMutation } from '../../appointment/hooks/mutations/useAppointmentMutations';
import { formatColumnDay, formatIsoTime, slotDurationMinutes, toDateKey } from '../../../shared/lib/appointmentDate';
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
} from '@/shared/components/learning/studentStyles';
import { cn } from '@/shared/lib/utils';

const MAX_REASON = 500;

export default function BookAppointment() {
  const [searchParams] = useSearchParams();
  const advisingRequestId = advisingRequestIdFromParams(searchParams);
  const [date, setDate] = useState(toDateKey(new Date()));
  const [timeWindow, setTimeWindow] = useState<TimeWindow>(EMPTY_TIME_WINDOW);
  /** Persisted time-of-day keys ("HH:mm") so switching dates preserves the chosen slot range. */
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);
  const [persistedRange, setPersistedRange] = useState<TimeWindow>(EMPTY_TIME_WINDOW);
  const [reason, setReason] = useState('');
  const [consultationMode, setConsultationMode] = useState<ConsultationMode>('CHAT');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [touched, setTouched] = useState(false);

  const booking = useBookingAdvisor(date, timeWindow);
  const { advisorId } = booking;
  const progressQuery = useMyProgress();
  const slotsQuery = useAvailableSlots(date, advisorId ?? undefined);
  const filteredSlots = useMemo(
    () => filterSlotsByWindow(slotsQuery.data ?? [], timeWindow),
    [slotsQuery.data, timeWindow],
  );
  const bookMutation = useBookAppointmentMutation();
  const appointments = useQuery({
    queryKey: ['appointments', 'student'],
    queryFn: appointmentService.getStudentAppointments,
  });

  const chosenSlotObjects = useMemo(() => {
    const timeSet = new Set(selectedTimes);
    return (slotsQuery.data ?? [])
      .filter((s) => timeSet.has(formatIsoTime(s.startTime)))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [slotsQuery.data, selectedTimes]);

  const selectedSlots = useMemo(() => chosenSlotObjects.map((s) => s.startTime), [chosenSlotObjects]);

  const bookingStart = chosenSlotObjects[0]?.startTime ?? null;
  const bookingEnd = chosenSlotObjects[chosenSlotObjects.length - 1]?.endTime ?? null;
  const totalMinutes = bookingStart && bookingEnd ? slotDurationMinutes(bookingStart, bookingEnd) : null;
  const selectedTimeRange: TimeWindow = useMemo(
    () =>
      bookingStart && bookingEnd
        ? { from: formatIsoTime(bookingStart), to: formatIsoTime(bookingEnd) }
        : persistedRange,
    [bookingStart, bookingEnd, persistedRange],
  );

  const clearSelection = () => {
    setSelectedTimes([]);
    setPersistedRange(EMPTY_TIME_WINDOW);
  };

  const stepOneReady = consultationMode !== 'OFFLINE' || preferredLocation.trim().length > 0;
  const reasonMissing = touched && reason.trim().length === 0;
  const canSubmit =
    !!bookingStart &&
    reason.trim().length > 0 &&
    stepOneReady &&
    !bookMutation.isPending &&
    (!!advisorId || booking.listUnavailable);

  const suggestAgendaWithAi = () => {
    setReason(draftAgenda(progressQuery.data).slice(0, MAX_REASON));
    setTouched(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!bookingStart || !stepOneReady || reason.trim().length === 0) return;
    bookMutation.mutate(
      {
        ...(advisorId ? { advisorId } : {}),
        startTime: bookingStart,
        ...(bookingEnd ? { endTime: bookingEnd } : {}),
        reason: reason.trim(),
        consultationMode,
        ...(consultationMode === 'OFFLINE' ? { preferredLocation: preferredLocation.trim() } : {}),
        ...(advisingRequestId ? { advisingRequestId } : {}),
      },
      {
        onSuccess: () => {
          setReason('');
          setPreferredLocation('');
          clearSelection();
          setTouched(false);
        },
      },
    );
  };

  const slotEnd = bookingEnd ? formatIsoTime(bookingEnd) : null;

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
            'grid h-full min-h-0 flex-1 gap-4',
            'lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]',
            'xl:grid-cols-[260px_minmax(0,1fr)_360px] xl:grid-rows-[minmax(0,1fr)] xl:overflow-hidden',
            '2xl:grid-cols-[280px_minmax(0,1fr)_380px] 2xl:grid-rows-[minmax(0,1fr)]',
          )}
        >
          <div className="flex h-full min-h-0 flex-col lg:col-start-1 lg:row-start-1">
            {booking.listUnavailable ? (
              <div className="rounded-lg border border-line bg-white p-4 text-[13px] font-medium text-ink-muted shadow-2xs">
                Choosing a specific advisor is unavailable right now — your request goes to your assigned advisor.
              </div>
            ) : (
              <AdvisorPicker
                className="max-h-80 lg:max-h-none lg:flex-1"
                advisors={booking.advisors}
                value={advisorId}
                onChange={(next) => { booking.pick(next); }}
                slotCounts={booking.slotCounts}
                isLoading={booking.advisorsQuery.isLoading}
                isError={booking.advisorsQuery.isError}
                onRetry={() => void booking.advisorsQuery.refetch()}
              />
            )}
          </div>

          <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden lg:col-start-1 lg:row-start-2 xl:col-start-2 xl:row-start-1">
            <div className="shrink-0">
              <DateSelector
                value={date}
                onChange={setDate}
                timeWindow={timeWindow}
                advisorId={advisorId}
              />
            </div>
            <TimeSlotPicker
              className="shrink-0"
              slots={filteredSlots}
              unfilteredCount={slotsQuery.data?.length ?? 0}
              date={date}
              onDateChange={setDate}
              timeWindow={timeWindow}
              selectedTimeRange={selectedTimeRange}
              onTimeWindowChange={(next) => { setTimeWindow(next); clearSelection(); }}
              onClearTimeWindow={() => { setTimeWindow(EMPTY_TIME_WINDOW); clearSelection(); }}
              selectedSlots={selectedSlots}
              onToggleSlot={(startTime) => {
                const allSlots = slotsQuery.data ?? [];
                const nextIso = toggleContiguousSlot(selectedSlots, startTime, allSlots, MAX_CONTIGUOUS_SLOTS);
                if (nextIso.length === selectedSlots.length && !selectedSlots.includes(startTime)) {
                  toast.info(`You can select at most ${MAX_CONTIGUOUS_SLOTS} contiguous slots per appointment.`);
                  return;
                }
                const byStart = new Map(allSlots.map((s) => [s.startTime, s]));
                const nextObjs = nextIso.map((t) => byStart.get(t)).filter((s): s is NonNullable<typeof s> => Boolean(s));
                setSelectedTimes(nextObjs.map((s) => formatIsoTime(s.startTime)));
                setPersistedRange(
                  nextObjs.length > 0
                    ? { from: formatIsoTime(nextObjs[0].startTime), to: formatIsoTime(nextObjs[nextObjs.length - 1].endTime) }
                    : EMPTY_TIME_WINDOW,
                );
              }}
              isLoading={slotsQuery.isLoading}
              isError={slotsQuery.isError}
              onRetry={() => slotsQuery.refetch()}
            />

            <form onSubmit={handleSubmit} className={cn(studentPaneClass, 'min-h-0 flex-1')}>
              <div className={cn(studentPaneScrollClass, 'flex min-h-0 flex-1 flex-col gap-3 px-4 pt-3 pb-3')}>
                <BookingSummaryHeader
                  advisorName={booking.advisorName}
                  dateLabel={formatColumnDay(new Date(`${date}T00:00:00`))}
                  timeLabel={
                    bookingStart
                      ? `${formatIsoTime(bookingStart)}${slotEnd ? ` – ${slotEnd}` : ''}${totalMinutes ? ` (${totalMinutes}m)` : ''}`
                      : 'Not selected'
                  }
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
                  rows={2}
                  className="min-h-0 flex-1"
                />
              </div>

              <div className="flex shrink-0 items-center border-t border-line-soft bg-white px-4 py-2.5">
                <button type="submit" disabled={!canSubmit} className={cn(studentPrimaryButtonClass, 'w-full')}>
                  {bookMutation.isPending ? (
                    <CalendarClock className="size-4 motion-safe:animate-pulse" aria-hidden />
                  ) : (
                    <Send className="size-4" aria-hidden />
                  )}
                  {bookMutation.isPending ? 'Sending...' : 'Request appointment'}
                </button>
              </div>
            </form>
          </div>

          <div className="flex h-full min-h-0 flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-3 xl:row-span-1">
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
