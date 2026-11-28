// Cancel and reschedule modals for StudentAppointments.

import { useState } from 'react';
import { CalendarBlank as CalendarDays, CalendarX, Clock, User } from '@phosphor-icons/react';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { formatIsoDay, formatIsoTime, toDateKey } from '../../../shared/lib/appointmentDate';
import { DateSelector } from '../../appointment/components/DateSelector';
import { TimeSlotPicker } from '../../appointment/components/TimeSlotPicker';
import { useAvailableSlots } from '../../appointment/hooks/queries/useAppointmentQueries';
import {
  useCancelAppointmentMutation,
  useRescheduleAppointmentMutation,
} from '../../appointment/hooks/mutations/useAppointmentMutations';
import type { BookedAppointment } from '../../appointment/types/appointment';
import { studentEyebrowClass, studentLabelClass, studentPanelClass, studentTextareaClass } from '@/shared/components/learning/studentStyles';

const MAX_REASON = 500;

function AppointmentSummary({ item }: { item: BookedAppointment }) {
  return (
    <div className={`${studentPanelClass} grid gap-2 text-[13px] text-ink-primary sm:grid-cols-3`}>
      <span className="inline-flex items-center gap-1.5">
        <User className="size-4 text-ink-subtle" aria-hidden />
        {item.advisorName}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="size-4 text-ink-subtle" aria-hidden />
        {formatIsoDay(item.startTime)}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Clock className="size-4 text-ink-subtle" aria-hidden />
        {formatIsoTime(item.startTime)} – {formatIsoTime(item.endTime)}
      </span>
    </div>
  );
}

export function CancelAppointmentModal({
  item,
  onClose,
}: {
  item: BookedAppointment | null;
  onClose: () => void;
}) {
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
    <Modal open={!!item} onClose={close} title="Cancel appointment" className="max-w-[520px]">
      <ModalHeader
        icon={<CalendarX />}
        tone="danger"
        title="Cancel appointment"
        description="Your advisor will be notified. Tell them why you cannot attend."
        onClose={close}
        closeDisabled={cancel.isPending}
      />

      <ModalBody className="space-y-3">
        {item && <AppointmentSummary item={item} />}
        <div>
          <label htmlFor="cancel-reason" className={studentLabelClass}>
            Reason <span className="text-red-600">*</span>
          </label>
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
          <div className="mt-1 flex justify-between">
            <p className="text-[12px] text-red-600">{missing ? 'A reason is required.' : ''}</p>
            <p className="text-[11px] tabular-nums text-ink-subtle">
              {reason.length}/{MAX_REASON}
            </p>
          </div>
        </div>
      </ModalBody>

      <ModalFooter>
        <button type="button" onClick={close} className={modalButtonClass('secondary')}>
          Keep appointment
        </button>
        <button type="button" onClick={submit} disabled={cancel.isPending} className={modalButtonClass('danger')}>
          {cancel.isPending ? 'Cancelling...' : 'Cancel appointment'}
        </button>
      </ModalFooter>
    </Modal>
  );
}

export function RescheduleAppointmentModal({
  item,
  onClose,
}: {
  item: BookedAppointment | null;
  onClose: () => void;
}) {
  const reschedule = useRescheduleAppointmentMutation();
  const [date, setDate] = useState(toDateKey(new Date()));
  const [slot, setSlot] = useState<string | null>(null);
  const slots = useAvailableSlots(item ? date : null);

  const close = () => {
    setSlot(null);
    onClose();
  };

  const submit = () => {
    if (!item || !slot) return;
    reschedule.mutate({ id: item.id, startTime: slot }, { onSuccess: close });
  };

  return (
    <Modal open={!!item} onClose={close} title="Reschedule appointment" className="max-w-[640px]">
      <ModalHeader
        icon={<CalendarDays />}
        tone="brand"
        title="Reschedule appointment"
        description="Pick a new free slot. Your advisor will be notified of the change."
        onClose={close}
        closeDisabled={reschedule.isPending}
      />

      <ModalBody className="space-y-4">
        {item && (
          <div>
            <p className={studentEyebrowClass}>Current time</p>
            <div className="mt-1.5">
              <AppointmentSummary item={item} />
            </div>
          </div>
        )}
        <DateSelector
          value={date}
          onChange={(next) => {
            setDate(next);
            setSlot(null);
          }}
        />
        <TimeSlotPicker
          slots={slots.data ?? []}
          value={slot}
          onChange={setSlot}
          isLoading={slots.isLoading}
          isError={slots.isError}
          onRetry={() => slots.refetch()}
        />
      </ModalBody>

      <ModalFooter>
        <button type="button" onClick={close} className={modalButtonClass('secondary')}>
          Close
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={!slot || reschedule.isPending}
          className={modalButtonClass('primary')}
        >
          {reschedule.isPending ? 'Saving...' : slot ? `Move to ${formatIsoTime(slot)}` : 'Choose a slot'}
        </button>
      </ModalFooter>
    </Modal>
  );
}
