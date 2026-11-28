import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/shared/lib/apiError';
import { aiKnowledgeService } from '@/modules/management/services/ai-knowledge.service';
import type { ReviewAiKnowledgeCandidate, SaveAiOfficialFact } from '../types/ai-knowledge';

export const AI_KNOWLEDGE_KEYS = {
  facts: ['admin', 'ai-knowledge', 'facts'] as const,
  candidates: (status: string) => ['admin', 'ai-knowledge', 'candidates', status] as const,
};

export const useAiFacts = () => useQuery({ queryKey: AI_KNOWLEDGE_KEYS.facts, queryFn: aiKnowledgeService.listFacts });

export const useAiCandidates = (status = 'PENDING') =>
  useQuery({ queryKey: AI_KNOWLEDGE_KEYS.candidates(status), queryFn: () => aiKnowledgeService.listCandidates(status) });

export const useAiKnowledgeMutations = () => {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'ai-knowledge'] });

  const saveFact = useMutation({
    mutationFn: ({ id, body }: { id?: string; body: SaveAiOfficialFact }) =>
      id ? aiKnowledgeService.updateFact(id, body) : aiKnowledgeService.createFact(body),
    onSuccess: () => {
      toast.success('Fact saved. The AI advisor uses it from the next message.');
      refresh();
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Could not save the fact')),
  });

  const deleteFact = useMutation({
    mutationFn: (id: string) => aiKnowledgeService.deleteFact(id),
    onSuccess: () => {
      toast.success('Fact deleted');
      refresh();
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Could not delete the fact')),
  });

  const review = useMutation({
    mutationFn: ({ id, body }: { id: string; body: ReviewAiKnowledgeCandidate }) =>
      aiKnowledgeService.reviewCandidate(id, body),
    onSuccess: (_fact, { body }) => {
      toast.success(body.action === 'APPROVE' ? 'Approved: it is now an official fact' : 'Rejected');
      refresh();
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Could not review this item')),
  });

  return { saveFact, deleteFact, review };
};
