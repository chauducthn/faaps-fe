// Cancel and reschedule modals for StudentAppointments.

import { useMemo, useState, type ReactNode } from 'react';
import { ArrowRight, CalendarBlank as CalendarDays, CalendarX, Clock, SpinnerGap, User } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { formatIsoDay, formatIsoTime, slotDurationMinutes, toDateKey } from '../../../shared/lib/appointmentDate';
import { cn } from '@/shared/lib/utils';
import { BookingStatusBadge } from '../../appointment/components/AppointmentBits';
import { DateSelector } from '../../appointment/components/DateSelector';
import { TimeSlotPicker } from '../../appointment/components/TimeSlotPicker';
import { MAX_CONTIGUOUS_SLOTS, toggleContiguousSlot } from '../../appointment/utils/slotFilter';
import { useAvailableSlots } from '../../appointment/hooks/queries/useAppointmentQueries';
import {
  useCancelAppointmentMutation,
  useRescheduleAppointmentMutation,
} from '../../appointment/hooks/mutations/useAppointmentMutations';
import type { BookedAppointment } from '../../appointment/types/appointment';
import { studentEyebrowClass, studentLabelClass, studentTextareaClass } from '@/shared/components/learning/studentStyles';

const MAX_REASON = 500;

const TONE_TILE = {
  brand: 'bg-brand-soft text-brand ring-brand/20',
  danger: 'bg-red-50 text-red-600 ring-red-600/20',
  neutral: 'bg-white text-ink-secondary ring-line',
} as const;

type CellTone = keyof typeof TONE_TILE;

function SummaryCell({ icon, label, value, tone = 'neutral' }: { icon: ReactNode; label: string; value: string; tone?: CellTone }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 bg-surface-page px-3 py-2.5">
      <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-md ring-1 ring-inset [&_svg]:size-4', TONE_TILE[tone])}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">{label}</p>
        <p className="mt-0.5 truncate text-[13px] font-semibold tabular-nums text-ink-primary">{value}</p>
      </div>
    </div>
  );
}

function AppointmentSummary({ item, tone = 'brand' }: { item: BookedAppointment; tone?: 'brand' | 'danger' }) {
  const minutes = slotDurationMinutes(item.startTime, item.endTime);
  return (
    <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
      <SummaryCell icon={<User aria-hidden />} label="Advisor" value={item.advisorName} tone={tone} />
      <SummaryCell icon={<CalendarDays aria-hidden />} label="Date" value={formatIsoDay(item.startTime)} />
      <SummaryCell
        icon={<Clock aria-hidden />}
        label={minutes ? `Time · ${minutes}m` : 'Time'}
        value={`${formatIsoTime(item.startTime)} – ${formatIsoTime(item.endTime)}`}
      />
    </div>
  );
}

export function CancelAppointmentModal({ item, onClose }: { item: BookedAppointment | null; onClose: () => void }) {
  const cancel = useCancelAppointmentMutation();
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const missing = touched && reason.trim().length === 0;

  const close = () => {
    setReason('');
    setTouched(false);
    onClose();
  };

  const submit = () => {
    setTouched(true);
    if (!item || reason.trim().length === 0) return;
    cancel.mutate({ id: item.id, reason: reason.trim() }, { onSuccess: close });
  };

  return (
    <Modal open={!!item} onClose={close} title="Cancel appointment" className="max-w-[540px]">
      <ModalHeader
        icon={<CalendarX aria-hidden />}
        tone="danger"
        title="Cancel appointment"
        description="Let your advisor know why you can't attend."
        onClose={close}
        closeDisabled={cancel.isPending}
        actions={item ? <BookingStatusBadge status={item.status} /> : undefined}
      />

      <ModalBody className="space-y-4">
        {item && <AppointmentSummary item={item} tone="danger" />}
        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <label htmlFor="cancel-reason" className={`${studentLabelClass} !mb-0`}>
              Reason for cancellation <span className="text-red-600">*</span>
            </label>
            <span className="text-[11px] tabular-nums text-ink-subtle">
              {reason.length}/{MAX_REASON}
            </span>
          </div>
          <textarea
            id="cancel-reason"
            rows={4}
            maxLength={MAX_REASON}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={missing}
            placeholder="I have a clash with an exam..."
            className={studentTextareaClass(missing)}
          />
          {missing && <p className="mt-1.5 text-[12px] text-red-600">Please enter a reason before cancelling.</p>}
        </div>
      </ModalBody>

      <ModalFooter>
        <button type="button" onClick={close} disabled={cancel.isPending} className={modalButtonClass('secondary')}>
          Keep appointment
        </button>
        <button type="button" onClick={submit} disabled={cancel.isPending} className={modalButtonClass('danger')}>
          {cancel.isPending && <SpinnerGap className="size-4 animate-spin" aria-hidden />}
          Cancel appointment
        </button>
      </ModalFooter>
    </Modal>
  );
}

export function RescheduleAppointmentModal({ item, onClose }: { item: BookedAppointment | null; onClose: () => void }) {
  const reschedule = useRescheduleAppointmentMutation();
  const [date, setDate] = useState(toDateKey(new Date()));
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const slots = useAvailableSlots(item ? date : null, item?.advisorId);

  const chosenSlotObjects = useMemo(() => {
    const selectedSet = new Set(selectedSlots);
    return (slots.data ?? [])
      .filter((s) => selectedSet.has(s.startTime))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [slots.data, selectedSlots]);

  const bookingStart = chosenSlotObjects[0]?.startTime ?? null;
  const bookingEnd = chosenSlotObjects[chosenSlotObjects.length - 1]?.endTime ?? null;
  const totalMinutes = bookingStart && bookingEnd ? slotDurationMinutes(bookingStart, bookingEnd) : null;

  const close = () => {
    setSelectedSlots([]);
    onClose();
  };

  const submit = () => {
    if (!item || !bookingStart) return;
    reschedule.mutate(
      { id: item.id, startTime: bookingStart, ...(bookingEnd ? { endTime: bookingEnd } : {}) },
      { onSuccess: close },
    );
  };

  return (
    <Modal open={!!item} onClose={close} title="Reschedule appointment" className="max-w-[640px]">
      <ModalHeader
        icon={<CalendarDays aria-hidden />}
        tone="brand"
        title="Reschedule appointment"
        description="Pick one or more contiguous free slots. Your advisor will be notified of the change."
        onClose={close}
        closeDisabled={reschedule.isPending}
        actions={item ? <BookingStatusBadge status={item.status} /> : undefined}
      />

      <ModalBody className="space-y-4">
        {item && (
          <section className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={studentEyebrowClass}>Current time</p>
              {bookingStart && (
                <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                  <ArrowRight className="size-3" aria-hidden />
                  New: {formatIsoDay(bookingStart)} · {formatIsoTime(bookingStart)}
                  {bookingEnd ? ` – ${formatIsoTime(bookingEnd)}` : ''}
                  {totalMinutes ? ` (${totalMinutes}m)` : ''}
                </span>
              )}
            </div>
            <AppointmentSummary item={item} tone="brand" />
          </section>
        )}
        <DateSelector
          value={date}
          advisorId={item?.advisorId}
          onChange={(next) => {
            setDate(next);
            setSelectedSlots([]);
          }}
        />
        <TimeSlotPicker
          slots={slots.data ?? []}
          selectedSlots={selectedSlots}
          onToggleSlot={(startTime) => {
            const allSlots = slots.data ?? [];
            const next = toggleContiguousSlot(selectedSlots, startTime, allSlots, MAX_CONTIGUOUS_SLOTS);
            if (next.length === selectedSlots.length && !selectedSlots.includes(startTime)) {
              toast.info(`You can select at most ${MAX_CONTIGUOUS_SLOTS} contiguous slots per appointment.`);
              return;
            }
            setSelectedSlots(next);
          }}
          isLoading={slots.isLoading}
          isError={slots.isError}
          onRetry={() => slots.refetch()}
        />
      </ModalBody>

      <ModalFooter>
        <button type="button" onClick={close} disabled={reschedule.isPending} className={modalButtonClass('secondary')}>
          Close
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={!bookingStart || reschedule.isPending}
          className={modalButtonClass('primary')}
        >
          {reschedule.isPending && <SpinnerGap className="size-4 animate-spin" aria-hidden />}
          {bookingStart
            ? `Move to ${formatIsoTime(bookingStart)}${bookingEnd ? ` – ${formatIsoTime(bookingEnd)}` : ''}`
            : 'Choose a slot'}
        </button>
      </ModalFooter>
    </Modal>
  );
}
