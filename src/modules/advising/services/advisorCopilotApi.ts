// src/modules/advising/services/advisorCopilotApi.ts
// API cho AI Copilot hỗ trợ cố vấn (Flow 4) + tư vấn chủ động (Flow 3).
//
// Endpoint BE đã hiện thực (role ADVISOR):
//   POST /advisor/ai/students/{studentId}/brief        → CopilotResult
//   POST /advisor/ai/sessions/{sessionId}/draft-summary → CopilotResult
//   POST /advisor/appointments                            → ProactiveSessionResult
//   POST /advisor/appointments/email                      → ProactiveSessionResult

import { apiClient } from '@/shared/lib/apiClient';
import { getCsrfHeaders } from '@/shared/lib/csrf';
import type {
  CopilotResult,
  DraftSummaryDto,
  EmailAdvisingDto,
  ProactiveAppointmentDto,
  ProactiveSessionResult,
} from '../types/advisor-copilot';

export const advisorCopilotApi = {
  /**
   * Sinh "advising brief" cho 1 sinh viên: tóm tắt rủi ro học vụ, điểm cần trao đổi
   * và gợi ý kế hoạch học kỳ tới (AI đọc hồ sơ SV + chương trình đào tạo).
   */
  generateStudentBrief: async (studentId: string): Promise<CopilotResult> => {
    const { data } = await apiClient.post<CopilotResult>(
      `/advisor/ai/students/${studentId}/brief`,
      {},
      { headers: await getCsrfHeaders() },
    );
    return data;
  },

  /**
   * Biến ghi chú thô của cố vấn thành tóm tắt buổi tư vấn có cấu trúc
   * (điểm đã trao đổi, đầu việc đã thống nhất, kế hoạch theo dõi).
   */
  draftSessionSummary: async (sessionId: string, body: DraftSummaryDto): Promise<CopilotResult> => {
    const { data } = await apiClient.post<CopilotResult>(
      `/advisor/ai/sessions/${sessionId}/draft-summary`,
      body,
      { headers: await getCsrfHeaders() },
    );
    return data;
  },

  /**
   * Cố vấn tự tạo lịch hẹn cho sinh viên (dùng cho SV at-risk ở Flow 3).
   * `sessionType`: SCHEDULED | VIRTUAL | WALK_IN.
   */
  createProactiveAppointment: async (body: ProactiveAppointmentDto): Promise<ProactiveSessionResult> => {
    const { data } = await apiClient.post<ProactiveSessionResult>(
      '/advisor/appointments',
      body,
      { headers: await getCsrfHeaders() },
    );
    return data;
  },

  /** Cố vấn gửi tư vấn qua email cho sinh viên (Flow 3 — hình thức tư vấn qua email). */
  sendEmailAdvising: async (body: EmailAdvisingDto): Promise<ProactiveSessionResult> => {
    const { data } = await apiClient.post<ProactiveSessionResult>(
      '/advisor/appointments/email',
      body,
      { headers: await getCsrfHeaders() },
    );
    return data;
  },
};
