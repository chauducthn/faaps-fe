// Student booking page. Advisors in the student's major group come first; opened from a ticket
// (?advisingRequestId=<id>) the new appointment is linked to that ticket.
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ArrowCounterClockwise, CalendarDot as CalendarClock, CalendarPlus, Eye, LinkSimple, PaperPlaneTilt as Send } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AdvisorPicker } from '../../appointment/components/AdvisorPicker';
import { DateSelector } from '../../appointment/components/DateSelector';
import { TimeSlotPicker } from '../../appointment/components/TimeSlotPicker';
import {
  ConsultationModePicker,
  type ConsultationMode,
} from '../../appointment/components/ConsultationModePicker';
import { EMPTY_TIME_WINDOW, MAX_CONTIGUOUS_SLOTS, filterSlotsByWindow, toggleContiguousSlot, type TimeWindow } from '../../appointment/utils/slotFilter';
import { useAvailableSlots } from '../../appointment/hooks/queries/useAppointmentQueries';
import { useBookAppointmentMutation } from '../../appointment/hooks/mutations/useAppointmentMutations';
import { formatColumnDay, formatIsoTime, slotDurationMinutes, toDateKey } from '../../../shared/lib/appointmentDate';
import { appointmentService } from '../../appointment/services/appointmentService';
import { StudentAppointments } from '../components/StudentAppointments';
import {
  ActiveSessionPane,
  AppointmentDetailsSidebar,
  findDueAppointment,
  findNextUpcomingAppointment,
  isAppointmentLive,
} from '../components/ActiveSessionPane';
import { BookingAgendaField } from '../components/BookingAgendaField';
import { BookingSummaryHeader } from '../components/BookingSummaryHeader';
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
  const [searchParams, setSearchParams] = useSearchParams();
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
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(() => searchParams.get('appointment'));
  const [centerTab, setCenterTab] = useState<'book' | 'session'>(() => (searchParams.get('appointment') ? 'session' : 'book'));
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const linkedId = searchParams.get('appointment');
    if (linkedId) {
      setSelectedAppointmentId(linkedId);
      setCenterTab('session');
    }
  }, [searchParams]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const booking = useBookingAdvisor(date, timeWindow);
  const { advisorId } = booking;
  const selectedAdvisor = useMemo(
    () => (advisorId ? booking.advisors.find((a) => a.id === advisorId) ?? null : null),
    [advisorId, booking.advisors],
  );
  const selectedAdvisorMeta = useMemo(() => {
    if (!selectedAdvisor) return null;
    const majors = selectedAdvisor.majors?.length
      ? selectedAdvisor.majors.join(', ')
      : selectedAdvisor.majorGroupCode ?? null;
    const cohorts = selectedAdvisor.cohorts?.length ? selectedAdvisor.cohorts.join(', ') : null;
    const text = [majors, cohorts].filter(Boolean).join(' · ');
    return text || null;
  }, [selectedAdvisor]);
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

  const dueAppointment = useMemo(
    () => findDueAppointment(appointments.data, nowMs),
    [appointments.data, nowMs],
  );
  const nextUpcoming = useMemo(
    () => findNextUpcomingAppointment(appointments.data, nowMs),
    [appointments.data, nowMs],
  );
  const selectedAppointment = useMemo(
    () => (selectedAppointmentId ? (appointments.data ?? []).find((item) => item.id === selectedAppointmentId) ?? null : null),
    [appointments.data, selectedAppointmentId],
  );
  const sessionAppointment = selectedAppointment ?? dueAppointment ?? nextUpcoming;
  const activeAppointmentId = selectedAppointmentId ?? sessionAppointment?.id ?? null;
  const isSessionLive = isAppointmentLive(sessionAppointment, nowMs);
  const effectiveTab = centerTab === 'session' && activeAppointmentId ? 'session' : 'book';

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
            {effectiveTab === 'session' && activeAppointmentId ? (
              <AppointmentDetailsSidebar
                className="max-h-80 lg:max-h-full"
                appointmentId={activeAppointmentId}
                appointment={sessionAppointment}
              />
            ) : booking.listUnavailable ? (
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
            <div
              role="tablist"
              aria-label="Booking workspace view"
              className="grid shrink-0 grid-cols-2 gap-1 rounded-lg border border-line bg-white p-1 shadow-2xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'book'}
                onClick={() => {
                  setCenterTab('book');
                  if (searchParams.has('appointment')) {
                    setSearchParams((current) => {
                      current.delete('appointment');
                      return current;
                    });
                  }
                }}
                className={cn(
                  'inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors',
                  effectiveTab === 'book'
                    ? 'bg-brand text-white'
                    : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary',
                )}
              >
                <CalendarPlus className="size-3.5" aria-hidden />
                Book appointment
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'session'}
                disabled={!activeAppointmentId}
                onClick={() => { if (activeAppointmentId) setCenterTab('session'); }}
                title={
                  isSessionLive && sessionAppointment
                    ? `Active with ${sessionAppointment.advisorName} (${formatIsoTime(sessionAppointment.startTime)} – ${formatIsoTime(sessionAppointment.endTime)})`
                    : sessionAppointment
                      ? `View details for ${sessionAppointment.advisorName} (${formatIsoTime(sessionAppointment.startTime)})`
                      : 'No appointments selected yet'
                }
                className={cn(
                  'inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors',
                  effectiveTab === 'session'
                    ? 'bg-brand text-white'
                    : activeAppointmentId
                      ? 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
                      : 'cursor-not-allowed text-ink-subtle opacity-50',
                )}
              >
                {isSessionLive ? (
                  <span
                    className={cn(
                      'size-2 shrink-0 rounded-full',
                      effectiveTab === 'session' ? 'bg-white' : 'bg-emerald-500 motion-safe:animate-pulse',
                    )}
                    aria-hidden
                  />
                ) : (
                  <Eye className="size-3.5" aria-hidden />
                )}
                <span>{isSessionLive ? 'Active session' : 'View details'}</span>
                {sessionAppointment && (
                  <span
                    className={cn(
                      'hidden rounded-sm px-1.5 py-0.5 text-[10px] font-semibold tabular-nums sm:inline',
                      effectiveTab === 'session'
                        ? 'bg-white/20 text-white'
                        : isSessionLive
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20'
                          : 'bg-surface-page text-ink-muted ring-1 ring-inset ring-line',
                    )}
                  >
                    {formatIsoTime(sessionAppointment.startTime)}
                  </span>
                )}
              </button>
            </div>

            {effectiveTab === 'session' && activeAppointmentId ? (
              <ActiveSessionPane
                appointmentId={activeAppointmentId}
                appointment={sessionAppointment}
                isLive={isSessionLive}
                nowMs={nowMs}
              />
            ) : (
              <>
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
                  <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
                    <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Booking details</h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          clearSelection();
                          setReason('');
                          setPreferredLocation('');
                          setTouched(false);
                        }}
                        disabled={bookMutation.isPending}
                        aria-label="Reset booking form"
                        title="Reset form"
                        className="inline-flex size-8 items-center justify-center rounded-md border border-line bg-surface-page text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary disabled:opacity-50"
                      >
                        <ArrowCounterClockwise className="size-4" aria-hidden />
                      </button>
                      <button
                        type="submit"
                        disabled={!canSubmit}
                        className={cn(studentPrimaryButtonClass, 'h-8 rounded-md px-3.5 text-xs')}
                      >
                        {bookMutation.isPending ? (
                          <CalendarClock className="size-3.5 motion-safe:animate-pulse" aria-hidden />
                        ) : (
                          <Send className="size-3.5" aria-hidden />
                        )}
                        {bookMutation.isPending ? 'Sending...' : 'Request appointment'}
                      </button>
                    </div>
                  </div>

                  <div className={cn(studentPaneScrollClass, 'flex min-h-0 flex-1 flex-col gap-3 px-4 py-3')}>
                    <BookingSummaryHeader
                      advisorName={booking.advisorName}
                      advisorMeta={selectedAdvisorMeta}
                      dateLabel={`${formatColumnDay(new Date(`${date}T00:00:00`))}, ${new Date(`${date}T00:00:00`).getFullYear()}`}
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
                      rows={2}
                      className="min-h-0 flex-1"
                    />
                  </div>
                </form>
              </>
            )}
          </div>

          <div className="flex h-full min-h-0 flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-3 xl:row-span-1">
            <StudentAppointments
              className="min-h-44 lg:min-h-0 lg:flex-1"
              appointments={appointments.data}
              isLoading={appointments.isLoading}
              isError={appointments.isError}
              onRetry={() => appointments.refetch()}
              selectedAppointmentId={effectiveTab === 'session' ? activeAppointmentId : null}
              onViewDetails={(item) => {
                setSelectedAppointmentId(item.id);
                setCenterTab('session');
              }}
              onDeletedAppointments={(ids) => {
                if (selectedAppointmentId && ids.includes(selectedAppointmentId)) {
                  setSelectedAppointmentId(null);
                  setCenterTab('book');
                }
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
