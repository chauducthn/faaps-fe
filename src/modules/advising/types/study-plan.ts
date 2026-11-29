import type { CurriculumPlan } from '../../academic/services/studentAcademicService';

export type StudyPlanDecision = 'APPROVED' | 'REJECTED' | 'NEEDS_REVISION';
export type StudyPlanSummary = {
  id: string; studentId: string; studentCode: string | null; studentName: string | null;
  semesterCode: string; version: number; totalCredits: number;
  status: string; submittedAt: string | null;
};
export type StudyPlanPage = {
  items: StudyPlanSummary[]; page: number; size: number;
  totalElements: number; totalPages: number;
};
export type AdvisorStudyPlanDetail = {
  studentId: string; studentCode: string | null; studentName: string | null; plan: CurriculumPlan;
};
/** Số kế hoạch theo trạng thái — `GET /advisor/study-plans/counts`. */
export type StudyPlanCounts = {
  submitted: number; approved: number; needsRevision: number; rejected: number; total: number;
};
