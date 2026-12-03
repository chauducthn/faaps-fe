// Full-featured proactive meeting scheduler matching Book Appointment (date strip, contiguous slots, modes, agenda).

import { ArrowCounterClockwise, CalendarPlus, Clock, SpinnerGap, User } from '@phosphor-icons/react';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { studentInputClass, studentLabelClass } from '@/shared/components/learning/studentStyles';
import { DateSelector } from '@/modules/appointment/components/DateSelector';
import { TimeSlotPicker } from '@/modules/appointment/components/TimeSlotPicker';
import { ConsultationModePicker } from '@/modules/appointment/components/ConsultationModePicker';
import { BookingAgendaField } from '@/modules/learning/components/BookingAgendaField';
import type { AtRiskStudent } from '../../types/at-risk';
import { useScheduleOutreachForm } from './useScheduleOutreachForm';

const MAX_AGENDA = 500;

export function ScheduleOutreachModal({ student, onClose }: { student: AtRiskStudent; onClose: () => void }) {
  const form = useScheduleOutreachForm(student, onClose);

  return (
    <Modal open onClose={onClose} title="Schedule an advising meeting" className="max-w-3xl">
      <ModalHeader
        icon={<CalendarPlus />}
        title="Schedule an advising meeting"
        description={`${student.fullName ?? 'Student'} · ${student.studentCode} gets a notification and an email.`}
        onClose={onClose}
        closeDisabled={form.isPending}
        actions={
          <button
            type="button"
            onClick={form.resetForm}
            disabled={form.isPending}
            aria-label="Reset meeting form"
            title="Reset form"
            className={
              'inline-flex size-8 items-center justify-center rounded-md border border-line bg-surface-page ' +
              'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary disabled:opacity-50'
            }
          >
            <ArrowCounterClockwise className="size-4" aria-hidden />
          </button>
        }
      />

      <ModalBody className="max-h-[72vh] space-y-4 overflow-y-auto overscroll-contain">
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2">
          <div className="flex items-center gap-2.5 bg-surface-page px-3 py-2">
            <User className="size-4 shrink-0 text-brand" aria-hidden />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Student</p>
              <p className="truncate text-xs font-semibold text-ink-primary">
                {student.fullName ?? 'Student'} · {student.studentCode}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 bg-surface-page px-3 py-2">
            <Clock className="size-4 shrink-0 text-ink-muted" aria-hidden />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">{form.dateLabel}</p>
              <p className="truncate text-xs font-semibold tabular-nums text-ink-primary">{form.timeSummary}</p>
            </div>
          </div>
        </div>

        <DateSelector
          value={form.date}
          onChange={form.changeDate}
          timeWindow={form.timeWindow}
          advisorId={form.advisorId}
        />

        <TimeSlotPicker
          slots={form.filteredSlots}
          unfilteredCount={form.slotsQuery.data?.length ?? 0}
          date={form.date}
          onDateChange={form.changeDate}
          timeWindow={form.timeWindow}
          onTimeWindowChange={form.changeWindow}
          onClearTimeWindow={form.clearWindow}
          selectedSlots={form.selectedSlots}
          onToggleSlot={form.toggleSlot}
          isLoading={form.slotsQuery.isLoading}
          isError={form.slotsQuery.isError}
          onRetry={() => form.slotsQuery.refetch()}
        />

        {!form.slotStart && (
          <div>
            <label htmlFor="outreach-time" className={studentLabelClass}>
              Or pick a custom date &amp; time
            </label>
            <input
              id="outreach-time"
              type="datetime-local"
              value={form.customTime}
              onChange={(e) => form.setCustomTime(e.target.value)}
              className={studentInputClass(form.touched && (form.inPast || !form.customTime))}
            />
            {form.touched && form.inPast && (
              <p className="mt-1 text-xs font-medium text-red-600">Pick a time in the future.</p>
            )}
          </div>
        )}

        <ConsultationModePicker
          value={form.mode}
          onChange={form.setMode}
          location={form.location}
          onLocationChange={form.setLocation}
        />
        {form.locationMissing && (
          <p className="-mt-2 text-xs font-medium text-red-600">
            Enter a room or campus location for an in-person session.
          </p>
        )}

        {form.mode === 'MEET' && (
          <div>
            <label htmlFor="outreach-place" className={studentLabelClass}>
              Meeting link
            </label>
            <input
              id="outreach-place"
              value={form.meetingLink}
              onChange={(e) => form.setMeetingLink(e.target.value)}
              placeholder="Leave blank to auto-generate Google Meet link"
              className={studentInputClass()}
            />
          </div>
        )}

        <BookingAgendaField
          value={form.agenda}
          maxLength={MAX_AGENDA}
          missing={form.agendaMissing}
          onChange={form.setAgenda}
          onBlur={() => form.setTouched(true)}
          rows={3}
        />
      </ModalBody>

      <ModalFooter>
        <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>
          Cancel
        </button>
        <button type="button" onClick={form.submit} disabled={form.isPending} className={modalButtonClass('primary')}>
          {form.isPending && <SpinnerGap className="size-4 animate-spin" aria-hidden />}
          Schedule meeting
        </button>
      </ModalFooter>
    </Modal>
  );
}
