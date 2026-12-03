// State, queries, and decision mutation hook for the 2-column Advisor Study Plan Reviews workspace.

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiMessage } from '../../../shared/lib/apiMessage';
import { advisorStudyPlanService } from '../services/advisorStudyPlanService';
import { advisorService } from '../services/advisorService';
import { academicLookupService } from '../services/academicLookupService';
import type { StudyPlanStatusFilter } from '../components/study-plans/StudyPlansHeader';
import type { LookupCourse } from '../types/academic-lookup';
import type { StudyPlanDecision } from '../types/study-plan';

const PAGE_SIZE = 20;

interface ReviewDraft {
  planId: string;
  decision: StudyPlanDecision;
  comment: string;
  errorMessage: string;
}

const EMPTY_DRAFT: ReviewDraft = {
  planId: '',
  decision: 'APPROVED',
  comment: '',
  errorMessage: '',
};

export function useAdvisorStudyPlans() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<StudyPlanStatusFilter>('SUBMITTED');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState('');
  const [draft, setDraft] = useState<ReviewDraft>(EMPTY_DRAFT);

  const plans = useQuery({
    queryKey: ['advisor', 'study-plans', status, page],
    queryFn: () => advisorStudyPlanService.list(status, page, PAGE_SIZE),
  });
  const countsQuery = useQuery({
    queryKey: ['advisor', 'study-plans', 'counts'],
    queryFn: () => advisorStudyPlanService.getCounts(),
  });
  const courseCatalog = useQuery({
    queryKey: ['advisor', 'academic-catalog'],
    queryFn: () => academicLookupService.getCourses(),
    staleTime: 1000 * 60 * 5,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const items = plans.data?.items ?? [];
    if (!q) return items;
    return items.filter(
      (p) =>
        p.studentName?.toLowerCase().includes(q) ||
        p.studentCode?.toLowerCase().includes(q) ||
        p.semesterCode?.toLowerCase().includes(q),
    );
  }, [plans.data, search]);

  const activeId = useMemo(() => {
    if (filtered.length === 0) return '';
    return filtered.some((p) => p.id === selectedId) ? selectedId : filtered[0].id;
  }, [filtered, selectedId]);

  const activeDecision: StudyPlanDecision = draft.planId === activeId ? draft.decision : 'APPROVED';
  const activeComment = draft.planId === activeId ? draft.comment : '';
  const activeError = draft.planId === activeId ? draft.errorMessage : '';

  const detail = useQuery({
    queryKey: ['advisor', 'study-plan', activeId],
    queryFn: () => advisorStudyPlanService.detail(activeId),
    enabled: Boolean(activeId),
  });
  const selectedStudentId = detail.data?.studentId ?? '';
  const studentDetail = useQuery({
    queryKey: ['advisor', 'student-detail', selectedStudentId],
    queryFn: () => advisorService.getStudentDetail(selectedStudentId),
    enabled: Boolean(selectedStudentId),
  });

  const courseByCode = useMemo(() => {
    const map = new Map<string, LookupCourse>();
    for (const course of courseCatalog.data ?? []) map.set(course.code, course);
    return map;
  }, [courseCatalog.data]);

  const passedByCode = useMemo(() => {
    const map = new Map<string, number | null>();
    for (const row of studentDetail.data?.transcript ?? []) {
      const done = row.status === 'COMPLETED' || row.status === 'PASSED' || row.creditsEarned > 0;
      if (done && !map.has(row.courseCode)) map.set(row.courseCode, row.finalScore);
    }
    return map;
  }, [studentDetail.data]);

  const review = useMutation({
    mutationFn: () => advisorStudyPlanService.decide(activeId, activeDecision, activeComment.trim()),
    onSuccess: async () => {
      toast.success('Study plan review sent to student.');
      setSelectedId('');
      setDraft(EMPTY_DRAFT);
      await qc.invalidateQueries({ queryKey: ['advisor', 'study-plans'] });
      await qc.invalidateQueries({ queryKey: ['advisor', 'study-plan', activeId] });
    },
    onError: (error) =>
      setDraft((prev) => ({
        planId: activeId,
        decision: prev.planId === activeId ? prev.decision : 'APPROVED',
        comment: prev.planId === activeId ? prev.comment : '',
        errorMessage: apiMessage(error),
      })),
  });

  const submit = () => {
    if (!activeId) return;
    if (activeDecision !== 'APPROVED' && !activeComment.trim()) {
      setDraft({
        planId: activeId,
        decision: activeDecision,
        comment: activeComment,
        errorMessage: 'A comment is required for rejection or revision requests.',
      });
      return;
    }
    setDraft((prev) => ({ ...prev, planId: activeId, errorMessage: '' }));
    review.mutate();
  };

  return {
    status,
    search,
    page,
    filtered,
    activeId,
    activeDecision,
    activeComment,
    activeError,
    plans,
    countsQuery,
    detail,
    studentDetail,
    courseByCode,
    passedByCode,
    isSubmitting: review.isPending,
    setSearch,
    setPage,
    switchStatus: (next: StudyPlanStatusFilter) => {
      setStatus(next);
      setPage(0);
      setSelectedId('');
      setDraft(EMPTY_DRAFT);
    },
    selectPlan: (id: string) => {
      setSelectedId(id);
      setDraft(EMPTY_DRAFT);
    },
    setDecision: (decision: StudyPlanDecision) =>
      setDraft({ planId: activeId, decision, comment: activeComment, errorMessage: '' }),
    setComment: (comment: string) =>
      setDraft({ planId: activeId, decision: activeDecision, comment, errorMessage: '' }),
    resetDraft: () => setDraft(EMPTY_DRAFT),
    submit,
  };
}
