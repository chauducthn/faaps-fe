// Course substitutions — declaring that one course replaces another so that students
// who passed the old course are still credited for the curriculum requirement.
//
// CONTRACT (đọc từ OpenAPI của backend):
//   GET    /admin/course-substitutions                     -> DeclaredSubstitution[]
//   GET    /admin/course-substitutions/suggestions/{courseId} -> SubstitutionSuggestion[]
//   POST   /admin/course-substitutions                     -> { id, success, message }
//   DELETE /admin/course-substitutions/{id}                -> { success, message }
import { apiClient } from '../../../shared/lib/apiClient';
import { getCsrfHeaders } from '../../../shared/lib/csrf';

export interface DeclaredSubstitution {
  id: string;
  replacedCourseCode: string;
  replacedCourseName: string;
  replacementCourseCode: string;
  replacementCourseName: string;
  /** The cohort the substitution starts at; null when it applies to every cohort. */
  curriculumVersion: string | null;
  curriculumVersionId: string | null;
  majorCode: string | null;
  reason: string | null;
  declaredAt: string | null;
}

/** A course that may replace another one, with the reason it was proposed. */
export interface SubstitutionSuggestion {
  courseId: string;
  code: string;
  name: string;
  credits: number;
  reason: string;
}

export interface DeclareSubstitutionInput {
  /** The course of the curriculum that gets replaced. */
  replacedCourseId: string;
  /** The course the student may have taken instead. */
  replacementCourseId: string;
  /** The cohort the substitution starts at; omit to apply it everywhere. */
  curriculumVersionId?: string | null;
  reason?: string | null;
}

export const courseSubstitutionService = {
  list: async (): Promise<DeclaredSubstitution[]> => {
    const { data } = await apiClient.get<DeclaredSubstitution[]>('/admin/course-substitutions');
    return data ?? [];
  },

  /** The courses that look like a replacement for the given course. */
  suggestions: async (courseId: string): Promise<SubstitutionSuggestion[]> => {
    const { data } = await apiClient.get<SubstitutionSuggestion[]>(
      `/admin/course-substitutions/suggestions/${courseId}`,
    );
    return data ?? [];
  },

  declare: async (body: DeclareSubstitutionInput): Promise<void> => {
    await apiClient.post('/admin/course-substitutions', body, { headers: await getCsrfHeaders() });
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/admin/course-substitutions/${id}`, { headers: await getCsrfHeaders() });
  },
};
