// src/hooks/mutations/useAppointmentMutations.ts
import axios from 'axios';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { appointmentService } from '../../services/appointmentService';
import { apiErrorMessage } from '../../../../shared/lib/apiError';
import type {
  AdvisorScheduleAppointmentDto,
  BookAppointmentDto,
  ConfigureAvailabilityDto,
  UpdateAppointmentStatusDto,
} from '../../types/appointment';
import { APPOINTMENT_QUERY_KEYS } from '../queries/useAppointmentQueries';

/**
 * Advisor đọc lịch hẹn qua hai hệ key khác nhau:
 *   - `['appointments', ...]`  → lịch hẹn tuần + lịch rảnh (trang Advisor Appointments)
 *   - `['advisor', 'appointments', ...]` → lịch hẹn trong Student 360 Modal
 * Nên mọi mutation phải invalidate cả hai để UI đều cập nhật ngay.
 */
const invalidateAppointments = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: APPOINTMENT_QUERY_KEYS.all });
  qc.invalidateQueries({ queryKey: ['advisor', 'appointments'] });
};

export const useBookAppointmentMutation = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (body: BookAppointmentDto) => appointmentService.bookAppointment(body),
    onSuccess: () => {
      toast.success('Appointment requested', {
        description: 'Your advisor will review the request shortly.',
      });
      // The chosen slot is no longer free.
      qc.invalidateQueries({ queryKey: APPOINTMENT_QUERY_KEYS.all });
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Could not book the appointment.'));
    },
  });
};

/**
 * Advisor tự đặt lịch hẹn cho sinh viên (thường là từ 1 ticket tư vấn).
 *
 * `advisingRequestId` được gửi kèm để BE ghi vào
 * `advising_sessions.advising_request_id` ⇒ ticket gốc sẽ hiện
 * "Lịch hẹn đã được đặt".
 */
export const useScheduleAppointmentMutation = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (body: AdvisorScheduleAppointmentDto) =>
      appointmentService.scheduleAppointmentForStudent(body),
    onSuccess: () => {
      toast.success('Appointment scheduled', {
        description: 'The student has been notified.',
      });
      invalidateAppointments(qc);
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Could not schedule the appointment.'));
    },
  });
};

/**
 * Publishes the advisor's weekly availability.
 *
 * `silent` skips the success toast; the availability editor auto-saves every change and
 * shows its own quiet "Saved" status instead. Errors always toast.
 */
export const useConfigureAvailabilityMutation = (options?: { silent?: boolean }) => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (body: ConfigureAvailabilityDto) => appointmentService.configureAvailability(body),
    onSuccess: () => {
      if (!options?.silent) {
        toast.success('Availability updated', {
          description: 'Students can now book the slots you published.',
        });
      }
      invalidateAppointments(qc);
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Could not save your availability.'));
    },
  });
};

export const useUpdateAppointmentStatusMutation = () => {
  const qc = useQueryClient();

  const STATUS_TOAST: Record<UpdateAppointmentStatusDto['status'], { title: string; description: string }> = {
    ACCEPTED: { title: 'Appointment accepted', description: 'The student has been notified.' },
    REJECTED: { title: 'Appointment rejected', description: 'The student has been notified.' },
    CANCELLED: { title: 'Appointment cancelled', description: 'The student has been notified.' },
    COMPLETED: { title: 'Appointment completed', description: 'Consultation summary has been saved.' },
    NO_SHOW: { title: 'Marked as no-show', description: 'The absence has been recorded.' },
  };

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateAppointmentStatusDto }) =>
      appointmentService.updateAppointmentStatus(id, body),
    onSuccess: (_data, vars) => {
      const toastContent = STATUS_TOAST[vars.body.status] ?? {
        title: 'Appointment updated',
        description: 'The student has been notified.',
      };
      toast.success(toastContent.title, { description: toastContent.description });
      invalidateAppointments(qc);
    },
    onError: (error) => {
      if (isMeetLinkRequired(error)) {
        toast.warning('Google Meet link needed', {
          description: 'Google Calendar is not connected. Paste a Meet link in the appointment, then accept again.',
        });
        return;
      }
      toast.error(apiErrorMessage(error, 'Could not update the appointment status.'));
    },
  });
};

/** The student (or advisor) cancels an appointment; the other side is notified by the backend. */
export const useCancelAppointmentMutation = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => appointmentService.cancelAppointment(id, reason),
    onSuccess: () => {
      toast.success('Appointment cancelled', { description: 'Your advisor has been notified.' });
      invalidateAppointments(qc);
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Could not cancel the appointment.'));
    },
  });
};

/** Moves an open appointment to another free slot. */
export const useRescheduleAppointmentMutation = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, startTime, endTime }: { id: string; startTime: string; endTime?: string }) =>
      appointmentService.rescheduleAppointment(id, startTime, endTime),
    onSuccess: () => {
      toast.success('Appointment rescheduled', { description: 'Your advisor has been notified of the new time.' });
      invalidateAppointments(qc);
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Could not reschedule the appointment.'));
    },
  });
};

/** Bulk-hides past/closed appointments from the student's History tab. */
export const useDeleteHistoryAppointmentsMutation = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => appointmentService.deleteHistoryAppointments(ids),
    onSuccess: (res) => {
      const count = res.deletedCount;
      toast.success(
        count === 1 ? 'Removed 1 appointment from history' : `Removed ${count} appointments from history`,
      );
      invalidateAppointments(qc);
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Could not remove selected history appointments.'));
    },
  });
};

/** Bulk-deletes completed or rejected appointments from the advisor's Advising Requests list. */
export const useBulkDeleteAdvisorAppointmentsMutation = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => appointmentService.bulkDeleteAdvisorAppointments(ids),
    onSuccess: (res) => {
      const count = res.deletedCount;
      toast.success(
        count === 1 ? 'Deleted 1 advising request' : `Deleted ${count} advising requests`,
      );
      invalidateAppointments(qc);
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Could not delete selected advising requests.'));
    },
  });
};

/** The backend could not create a Meet link (no Google Calendar) and needs one pasted by hand. */
export function isMeetLinkRequired(error: unknown) {
  if (!axios.isAxiosError(error) || error.response?.status !== 409) return false;
  const data = error.response.data as { message?: string; error?: string } | undefined;
  return data?.message === 'MEET_LINK_REQUIRED' || data?.error === 'MEET_LINK_REQUIRED';
}
