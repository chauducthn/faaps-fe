// State, slot selection, and submission hook for ScheduleOutreachModal.

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { apiMessage } from '@/shared/lib/apiMessage';
import { formatColumnDay, formatIsoTime, slotDurationMinutes, toDateKey } from '@/shared/lib/appointmentDate';
import { useAuth } from '@/modules/auth/stores/useAuth';
import type { ConsultationMode } from '@/modules/appointment/components/ConsultationModePicker';
import {
  EMPTY_TIME_WINDOW,
  MAX_CONTIGUOUS_SLOTS,
  filterSlotsByWindow,
  toggleContiguousSlot,
  type TimeWindow,
} from '@/modules/appointment/utils/slotFilter';
import { useAvailableSlots } from '@/modules/appointment/hooks/queries/useAppointmentQueries';
import type { AtRiskStudent } from '../../types/at-risk';
import { useScheduleOutreach } from '../../hooks/queries/useOutreach';
import { defaultAgenda, nextWorkingMorning } from './outreachFormat';

export function useScheduleOutreachForm(student: AtRiskStudent, onClose: () => void) {
  const advisorId = useAuth((s) => s.user?.id);
  const schedule = useScheduleOutreach();
  const [date, setDate] = useState(() => toDateKey(new Date()));
  const [timeWindow, setTimeWindow] = useState<TimeWindow>(EMPTY_TIME_WINDOW);
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [customTime, setCustomTime] = useState(nextWorkingMorning);
  const [mode, setMode] = useState<ConsultationMode>('MEET');
  const [meetingLink, setMeetingLink] = useState('');
  const [location, setLocation] = useState('');
  const [agenda, setAgenda] = useState(() => defaultAgenda(student));
  const [touched, setTouched] = useState(false);

  const slotsQuery = useAvailableSlots(date, advisorId ?? undefined);
  const filteredSlots = useMemo(
    () => filterSlotsByWindow(slotsQuery.data ?? [], timeWindow),
    [slotsQuery.data, timeWindow],
  );
  const chosenSlotObjects = useMemo(() => {
    const selectedSet = new Set(selectedSlots);
    return (slotsQuery.data ?? [])
      .filter((s) => selectedSet.has(s.startTime))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [slotsQuery.data, selectedSlots]);

  const slotStart = chosenSlotObjects[0]?.startTime ?? null;
  const slotEnd = chosenSlotObjects[chosenSlotObjects.length - 1]?.endTime ?? null;
  const durationMinutes = slotStart && slotEnd ? slotDurationMinutes(slotStart, slotEnd) : null;
  const effectiveStart = slotStart ?? customTime;
  const inPast = !slotStart && customTime !== '' && new Date(customTime).getTime() < Date.now();
  const locationMissing = touched && mode === 'OFFLINE' && !location.trim();
  const agendaMissing = touched && !agenda.trim();
  const invalid = !effectiveStart || inPast || !agenda.trim() || (mode === 'OFFLINE' && !location.trim());

  const changeDate = (next: string) => { setDate(next); setSelectedSlots([]); };
  const changeWindow = (next: TimeWindow) => { setTimeWindow(next); setSelectedSlots([]); };
  const clearWindow = () => { setTimeWindow(EMPTY_TIME_WINDOW); setSelectedSlots([]); };

  const toggleSlot = (startTime: string) => {
    const allSlots = slotsQuery.data ?? [];
    const next = toggleContiguousSlot(selectedSlots, startTime, allSlots, MAX_CONTIGUOUS_SLOTS);
    if (next.length === selectedSlots.length && !selectedSlots.includes(startTime)) {
      toast.info(`You can select at most ${MAX_CONTIGUOUS_SLOTS} contiguous slots per appointment.`);
      return;
    }
    setSelectedSlots(next);
  };

  const resetForm = () => {
    setSelectedSlots([]);
    setTimeWindow(EMPTY_TIME_WINDOW);
    setCustomTime(nextWorkingMorning());
    setMode('MEET');
    setMeetingLink('');
    setLocation('');
    setAgenda(defaultAgenda(student));
    setTouched(false);
  };

  const submit = () => {
    setTouched(true);
    if (invalid) return;
    schedule.mutate(
      {
        studentId: student.id,
        sessionType: mode === 'OFFLINE' ? 'SCHEDULED' : 'VIRTUAL',
        consultationMode: mode,
        scheduledAt: effectiveStart,
        ...(slotEnd ? { endTime: slotEnd } : {}),
        meetingLink: mode === 'MEET' ? meetingLink.trim() || undefined : undefined,
        location: mode === 'OFFLINE' ? location.trim() || undefined : undefined,
        agenda: agenda.trim(),
      },
      {
        onSuccess: (res) => {
          const meetHint = res?.meetingLink ? ' Google Meet link created automatically.' : '';
          toast.success(
            `Meeting scheduled with ${student.fullName ?? student.studentCode}.${meetHint} The student was notified.`,
          );
          onClose();
        },
        onError: (error) => toast.error(apiMessage(error)),
      },
    );
  };

  const dateObj = new Date(`${date}T00:00:00`);
  const dateLabel = `${formatColumnDay(dateObj)}, ${dateObj.getFullYear()}`;
  const timeSummary = slotStart
    ? `${formatIsoTime(slotStart)}${slotEnd ? ` – ${formatIsoTime(slotEnd)}` : ''}${durationMinutes ? ` (${durationMinutes}m)` : ''}`
    : customTime
      ? `Custom: ${customTime.replace('T', ' ')}`
      : 'Pick a slot or custom time';

  return {
    advisorId, date, timeWindow, selectedSlots, customTime, mode, meetingLink, location, agenda, touched,
    slotsQuery, filteredSlots, slotStart, inPast, locationMissing, agendaMissing, dateLabel, timeSummary,
    isPending: schedule.isPending,
    setCustomTime, setMode, setMeetingLink, setLocation, setAgenda, setTouched,
    changeDate, changeWindow, clearWindow, toggleSlot, resetForm, submit,
  };
}
