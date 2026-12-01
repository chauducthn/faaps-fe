// src/services/appointmentService.ts
import { apiClient } from '../../../shared/lib/apiClient';
import { getCsrfHeaders } from '../../../shared/lib/csrf';
import type {
  AdvisorAppointment,
  AdvisorScheduleAppointmentDto,
  AvailabilitySlot,
  AvailableSlot,
  BookAppointmentDto,
  BookedAppointment,
  ConfigureAvailabilityDto,
  UpdateAppointmentStatusDto,
} from '../types/appointment';
import type { AdvisorOption } from '../types/advisorOption';
import type {
  AppointmentActionItem,
  AppointmentChatLiveStatus,
  AppointmentChatMessage,
  AppointmentRating,
  AppointmentRatingInput,
  AppointmentRatings,
  AppointmentReport,
  AppointmentReportInput,
  GoogleCalendarStatus,
} from './appointmentServiceTypes';

export type {
  AppointmentActionItem,
  AppointmentChatLiveStatus,
  AppointmentChatMessage,
  AppointmentRating,
  AppointmentRatingInput,
  AppointmentRatings,
  AppointmentReport,
  AppointmentReportInput,
  GoogleCalendarStatus,
};

const post = async <T>(url: string, body: unknown): Promise<T> =>
  (await apiClient.post<T>(url, body, { headers: await getCsrfHeaders() })).data;

/**
 * API lịch hẹn + lịch rảnh.
 */
export const appointmentService = {
  getChatMessages: async (id: string, role: 'student' | 'advisor') => {
    const { data } = await apiClient.get<AppointmentChatMessage[]>(`/${role}/appointments/${id}/messages`);
    return data ?? [];
  },
  sendChatMessage: async (id: string, role: 'student' | 'advisor', content: string) =>
    post<AppointmentChatMessage>(`/${role}/appointments/${id}/messages`, { content }),
  sendTypingStatus: async (id: string, role: 'student' | 'advisor', typing: boolean) => {
    try {
      await post<void>(`/${role}/appointments/${id}/messages/typing`, { typing });
    } catch {
      // Typing indicator is best-effort; never interrupt messaging on transient failures.
    }
  },
  getChatStatus: async (id: string, role: 'student' | 'advisor'): Promise<AppointmentChatLiveStatus> => {
    const { data } = await apiClient.get<AppointmentChatLiveStatus>(`/${role}/appointments/${id}/messages/status`);
    return data ?? { typingUser: null, aiTyping: false, streamingAiMessage: null };
  },
  getReport: async (id: string, role: 'student' | 'advisor') =>
    (await apiClient.get<AppointmentReport>(`/${role}/appointments/${id}/report`)).data,
  getReportRevisions: async (id: string) =>
    (await apiClient.get<Array<{ id: string; summary: string; outcome: string; internalNote: string; editedAt: string }>>(
      `/advisor/appointments/${id}/report/revisions`)).data,
  saveReport: async (id: string, body: AppointmentReportInput) =>
    (await apiClient.put<AppointmentReport>(`/advisor/appointments/${id}/report`, body,
      { headers: await getCsrfHeaders() })).data,
  getRatings: async (id: string, role: 'student' | 'advisor') =>
    (await apiClient.get<AppointmentRatings>(`/${role}/appointments/${id}/ratings`)).data,
  submitRating: async (id: string, role: 'student' | 'advisor', body: AppointmentRatingInput) =>
    post<{ submitted: boolean }>(`/${role}/appointments/${id}/rating`, body),
  getGoogleCalendarStatus: async () =>
    (await apiClient.get<GoogleCalendarStatus>('/advisor/google-calendar/status')).data,
  connectGoogleCalendar: async () =>
    (await apiClient.get<{ authUrl: string }>('/advisor/google-calendar/connect')).data,
  disconnectGoogleCalendar: async () =>
    (await apiClient.delete<{ disconnected: boolean }>('/advisor/google-calendar', { headers: await getCsrfHeaders() })).data,
  /** Advisor only: the current weekly availability template. */
  getAvailability: async (): Promise<AvailabilitySlot[]> => {
    const { data } = await apiClient.get<AvailabilitySlot[]>('/advisor/availability');
    return data ?? [];
  },

  /** Advisor only: replace the weekly availability template. */
  configureAvailability: async (body: ConfigureAvailabilityDto): Promise<void> => {
    await post<void>('/advisor/availability', body);
  },

  /** Student only: slots that are still free on the given date. */
  getAvailableSlots: async (date: string, advisorId?: string): Promise<AvailableSlot[]> => {
    const { data } = await apiClient.get<AvailableSlot[]>('/appointments/available-slots', {
      params: { date, ...(advisorId ? { advisorId } : {}) },
    });
    return data ?? [];
  },

  /**
   * Student only: the advisors that can be booked.
   *
   * BE đã sort ưu tiên cố vấn cùng Major Group lên đầu ⇒ FE chỉ cần đọc thứ
   * tự đó và gắn badge "Recommended · Same Major Group".
   */
  getBookableAdvisors: async (): Promise<AdvisorOption[]> => {
    const { data } = await apiClient.get<AdvisorOption[] | { data: AdvisorOption[] }>(
      '/student/appointments/advisors',
    );
    if (Array.isArray(data)) return data;
    return data?.data ?? [];
  },

  /** Student only: book one slot. */
  bookAppointment: async (body: BookAppointmentDto): Promise<BookedAppointment> => {
    return post<BookedAppointment>('/student/appointments', body);
  },

  /**
   * Advisor only: schedule a session for a student (usually from an advising ticket).
   *
   * Body mirrors `BookAppointmentDto` plus the target `studentId`:
   *   • `advisingRequestId` — ticket gốc; BE ghi vào
   *     `advising_sessions.advising_request_id` ⇒ ticket sẽ trả về
   *     `linkedAppointmentId` và hiển thị "Lịch hẹn đã được đặt".
   *   • `startTime` — ISO-8601 bắt đầu ca (30 phút).
   */
  scheduleAppointmentForStudent: async (body: AdvisorScheduleAppointmentDto): Promise<BookedAppointment> => {
    return post<BookedAppointment>('/advisor/appointments', body);
  },

  /** Advisor only: accept or reject a pending appointment. */
  updateAppointmentStatus: async (id: string, body: UpdateAppointmentStatusDto): Promise<BookedAppointment> => {
    return (
      await apiClient.put<BookedAppointment>(`/advisor/appointments/${id}/status`, body, {
        headers: await getCsrfHeaders(),
      })
    ).data;
  },

  /** Advisor only: the advisor's own appointments, for the weekly calendar. */
  getAdvisorAppointments: async (params: { from: string; to: string }): Promise<AdvisorAppointment[]> => {
    const { data } = await apiClient.get<AdvisorAppointment[]>('/advisor/appointments', { params });
    return data ?? [];
  },

  getStudentAppointments: async (): Promise<BookedAppointment[]> => {
    const { data } = await apiClient.get<BookedAppointment[]>('/student/appointments');
    return data ?? [];
  },

  getStudentAppointment: async (id: string): Promise<BookedAppointment> => {
    return (await apiClient.get<BookedAppointment>(`/student/appointments/${id}`)).data;
  },

  getAdvisorAppointment: async (id: string): Promise<BookedAppointment> => {
    return (await apiClient.get<BookedAppointment>(`/advisor/appointments/${id}`)).data;
  },

  cancelAppointment: async (id: string, reason: string): Promise<BookedAppointment> => {
    return (await apiClient.put<BookedAppointment>(`/appointments/${id}/cancel`, { reason }, { headers: await getCsrfHeaders() })).data;
  },

  /** Advisor only: full history for the List view (Upcoming / History tabs). */
  getAllAdvisorAppointments: async (): Promise<AdvisorAppointment[]> => {
    const { data } = await apiClient.get<AdvisorAppointment[]>('/advisor/appointments');
    return data ?? [];
  },

  rescheduleAppointment: async (id: string, startTime: string, endTime?: string): Promise<BookedAppointment> => {
    return (
      await apiClient.put<BookedAppointment>(
        `/appointments/${id}/reschedule`,
        { startTime, ...(endTime ? { endTime } : {}) },
        { headers: await getCsrfHeaders() },
      )
    ).data;
  },

  deleteHistoryAppointments: async (ids: string[]): Promise<{ deletedCount: number }> =>
    post<{ deletedCount: number }>('/student/appointments/history/delete', { ids }),

  bulkDeleteAdvisorAppointments: async (ids: string[]): Promise<{ deletedCount: number }> =>
    post<{ deletedCount: number }>('/advisor/appointments/bulk-delete', { ids }),
};
