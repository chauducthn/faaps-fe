// API for the Students to Advise page (Flow 3 — passive advising).

import { apiClient } from '@/shared/lib/apiClient';
import { getCsrfHeaders } from '@/shared/lib/csrf';
import type { AtRiskStudent, AtRiskStudentResponse } from '../types/at-risk';
import type { AtRiskFilters, OutreachDraft, OutreachSemester, StudentSignals } from '../types/outreach';

export const advisorOutreachApi = {
  semesters: async (): Promise<OutreachSemester[]> => {
    const { data } = await apiClient.get<OutreachSemester[]>('/advisor/outreach/semesters');
    return Array.isArray(data) ? data : [];
  },

  /** Flagged advisees, optionally limited to one semester's attendance and grades. */
  atRiskStudents: async (filters: AtRiskFilters): Promise<AtRiskStudentResponse> => {
    const { data } = await apiClient.get<AtRiskStudentResponse | AtRiskStudent[]>('/advisor/at-risk-students', {
      params: {
        semesterId: filters.semesterId || undefined,
        riskLevel: filters.riskLevel || undefined,
        reason: filters.reason || undefined,
        size: 200,
      },
    });
    if (Array.isArray(data)) return { data, total: data.length };
    return data ?? { data: [], total: 0 };
  },

  signals: async (studentId: string, semesterId?: string): Promise<StudentSignals> => {
    const { data } = await apiClient.get<StudentSignals>(`/advisor/outreach/students/${studentId}/signals`, {
      params: { semesterId: semesterId || undefined },
    });
    return data;
  },

  acknowledge: async (studentId: string, note: string): Promise<AtRiskStudent> => {
    const { data } = await apiClient.post<AtRiskStudent>(
      `/advisor/at-risk-students/${studentId}/acknowledge`,
      { note },
      { headers: await getCsrfHeaders() },
    );
    return data;
  },

  draftEmail: async (studentId: string): Promise<OutreachDraft> => {
    const { data } = await apiClient.post<OutreachDraft>(
      `/advisor/ai/students/${studentId}/outreach-draft`,
      {},
      { headers: await getCsrfHeaders() },
    );
    return data;
  },
};
