// src/modules/advising/types/advisor-copilot.ts
// Types cho AI Copilot hỗ trợ cố vấn (Flow 4 — "AI hỗ trợ quá trình tư vấn").
//
// Endpoint BE đã hiện thực (role ADVISOR):
//   POST /advisor/ai/students/{studentId}/brief        → CopilotResult
//   POST /advisor/ai/sessions/{sessionId}/draft-summary → CopilotResult

/** Kết quả từ AI Copilot. */
export interface CopilotResult {
  /** Nội dung do AI sinh ra (markdown/plain text). */
  content: string;
  /** true khi AI không khả dụng và BE trả về nội dung fallback tĩnh. */
  fallback: boolean;
}

/** Body của POST /advisor/ai/sessions/{sessionId}/draft-summary. */
export interface DraftSummaryDto {
  /** Ghi chú thô của cố vấn trong buổi tư vấn. */
  rawNotes: string;
}

/** Body của POST /advisor/appointments — cố vấn tự tạo lịch hẹn (Flow 3). */
export interface ProactiveAppointmentDto {
  /** students.user_id — sinh viên sẽ tham gia buổi tư vấn. */
  studentId: string;
  /** SCHEDULED | VIRTUAL | WALK_IN. */
  sessionType: string;
  /** ISO-8601 date-time (không bắt buộc với sessionType = WALK_IN / EMAIL). */
  scheduledAt?: string;
  /** Optional endTime when scheduling multiple contiguous slots. */
  endTime?: string;
  /** CHAT | MEET | OFFLINE. */
  consultationMode?: 'CHAT' | 'MEET' | 'OFFLINE';
  location?: string;
  meetingLink?: string;
  /** Nội dung / chủ đề buổi tư vấn (lưu vào `advising_sessions.agenda`). */
  agenda?: string;
}

/** Body của POST /advisor/appointments/email — tư vấn qua email (Flow 3). */
export interface EmailAdvisingDto {
  studentId: string;
  subject: string;
  message: string;
}

/** Kết quả tạo lịch hẹn / gửi email chủ động. */
export interface ProactiveSessionResult {
  sessionId: string;
  studentId: string;
  sessionType: string;
  status: string;
  scheduledAt: string | null;
  meetingLink?: string | null;
}
