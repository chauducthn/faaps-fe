import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { advisorOutreachApi } from '../../services/advisorOutreachApi';
import { advisorCopilotApi } from '../../services/advisorCopilotApi';
import type { AtRiskFilters } from '../../types/outreach';
import type { EmailAdvisingDto, ProactiveAppointmentDto } from '../../types/advisor-copilot';
import { AT_RISK_QUERY_KEY } from './useAtRiskStudents';

export const OUTREACH_KEY = ['advisor', 'outreach'] as const;

export const useOutreachSemesters = () =>
  useQuery({
    queryKey: [...OUTREACH_KEY, 'semesters'],
    queryFn: advisorOutreachApi.semesters,
    staleTime: 10 * 60_000,
  });

export const useOutreachStudents = (filters: AtRiskFilters, enabled = true) =>
  useQuery({
    queryKey: [...AT_RISK_QUERY_KEY, 'outreach', filters],
    queryFn: () => advisorOutreachApi.atRiskStudents(filters),
    enabled,
    staleTime: 60_000,
    retry: false,
    // Keep the list on screen while another semester or risk level loads.
    placeholderData: keepPreviousData,
  });

export const useStudentSignals = (studentId: string | null, semesterId?: string) =>
  useQuery({
    queryKey: [...OUTREACH_KEY, 'signals', studentId, semesterId ?? 'all'],
    queryFn: () => advisorOutreachApi.signals(studentId as string, semesterId),
    enabled: Boolean(studentId),
    staleTime: 60_000,
  });

/** Every outreach action changes the contact history, the at-risk list and the appointments. */
function useInvalidateOutreach() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: AT_RISK_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: OUTREACH_KEY });
    void queryClient.invalidateQueries({ queryKey: ['advisor', 'appointments'] });
    void queryClient.invalidateQueries({ queryKey: ['appointments'] });
  };
}

export const useScheduleOutreach = () => {
  const invalidate = useInvalidateOutreach();
  return useMutation({
    mutationFn: (body: ProactiveAppointmentDto) => advisorCopilotApi.createProactiveAppointment(body),
    onSuccess: invalidate,
  });
};

export const useEmailOutreach = () => {
  const invalidate = useInvalidateOutreach();
  return useMutation({
    mutationFn: (body: EmailAdvisingDto) => advisorCopilotApi.sendEmailAdvising(body),
    onSuccess: invalidate,
  });
};

export const useAcknowledgeStudent = () => {
  const invalidate = useInvalidateOutreach();
  return useMutation({
    mutationFn: ({ studentId, note }: { studentId: string; note: string }) =>
      advisorOutreachApi.acknowledge(studentId, note),
    onSuccess: invalidate,
  });
};

export const useOutreachDraft = () =>
  useMutation({ mutationFn: (studentId: string) => advisorOutreachApi.draftEmail(studentId) });
