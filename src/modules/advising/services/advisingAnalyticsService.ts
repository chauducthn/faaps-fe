import { apiClient } from '@/shared/lib/apiClient';

export interface AdvisingActivity {
  totalSessions: number;
  completedSessions: number;
  distinctStudents: number;
  statusCounts: Record<string, number>;
  modeCounts: Record<string, number>;
  averageStudentRating: number | null;
  noShowRate: number;
  rejectExpireRate: number;
  averageConfirmHours: number | null;
  onTimeReportRate: number;
  weeklyActivity: { weekStart: string; sessions: number; completed: number }[];
}

export interface StudentOutcome {
  studentId: string;
  semesterId: string;
  studentName: string;
  studentCode: string | null;
  sessionCount: number;
  semesterGpa: number | null;
  nextSemesterGpa: number | null;
  gpaDelta: number | null;
  academicStanding: string | null;
  nextAcademicStanding: string | null;
  failedCoursesDelta: number | null;
  warningsDelta: number | null;
  outcomeLabel: 'IMPROVED' | 'STABLE' | 'DECLINED' | 'INSUFFICIENT_DATA';
  advisorRatingAverage: number | null;
}

export interface AdvisorEffectiveness {
  advisorId: string;
  advisorName: string;
  email: string;
  totalSessions: number;
  completedSessions: number;
  noShowRate: number;
  averageStudentRating: number | null;
  improvedRate: number;
  declinedRate: number;
  averageConfirmHours: number | null;
  onTimeReportRate: number;
}

export interface AdvisingSessionRow {
  id: string;
  scheduledAt: string;
  studentId: string;
  studentName: string;
  advisorId: string;
  advisorName: string;
  consultationMode: string;
  status: string;
  studentRating: number | null;
  advisorRating: number | null;
}

const semesterParams = (semesterId?: string) => semesterId ? { semesterId } : undefined;

export const advisingAnalyticsService = {
  activity: async (semesterId?: string) =>
    (await apiClient.get<AdvisingActivity>('/advisor/reports/advising-activity', { params: semesterParams(semesterId) })).data,
  outcomes: async (semesterId?: string) =>
    (await apiClient.get<StudentOutcome[]>('/advisor/reports/student-outcomes', { params: semesterParams(semesterId) })).data,
  timeline: async (studentId: string) =>
    (await apiClient.get<{ studentId: string; studentName: string; semesters: Array<Record<string, unknown>> }>(
      `/advisor/reports/student-outcomes/${studentId}`)).data,
  effectiveness: async (semesterId?: string) =>
    (await apiClient.get<AdvisorEffectiveness[]>('/admin/advising-reports/advisor-effectiveness', { params: semesterParams(semesterId) })).data,
  advisorDetail: async (advisorId: string, semesterId?: string) =>
    (await apiClient.get<{ activity: AdvisingActivity; outcomes: StudentOutcome[]; sessions: AdvisingSessionRow[] }>(
      `/admin/advising-reports/advisor-effectiveness/${advisorId}`, { params: semesterParams(semesterId) })).data,
  sessions: async (params: { semesterId?: string; advisorId?: string; mode?: string; status?: string; page?: number; size?: number }) =>
    (await apiClient.get<{ content: AdvisingSessionRow[]; totalElements: number; totalPages: number; page: number; size: number }>(
      '/admin/advising-reports/sessions', { params })).data,
  detail: async (id: string) =>
    (await apiClient.get<{ session: Record<string, unknown>; report: Record<string, unknown>; ratings: Array<Record<string, unknown>>; messages: Array<Record<string, unknown>> }>(
      `/admin/advising-reports/sessions/${id}`)).data,
  exportExcel: async (semesterId?: string) =>
    (await apiClient.get<Blob>('/admin/advising-reports/export.xlsx', { params: semesterParams(semesterId), responseType: 'blob' })).data,
};
