import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/shared/lib/apiError';
import { aiKnowledgeService } from '@/modules/management/services/ai-knowledge.service';
import type { ExtractFactsOptions, ReviewAiKnowledgeCandidate, SaveAiOfficialFact } from '../types/ai-knowledge';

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

  // The API has no batch endpoint, so these run the single-item calls together and report how many went through.
  const reportBulk = (results: PromiseSettledResult<unknown>[], done: string) => {
    const ok = results.filter((r) => r.status === 'fulfilled').length;
    const failed = results.length - ok;
    if (ok > 0) toast.success(`${done} ${ok} item${ok === 1 ? '' : 's'}.`);
    if (failed > 0) toast.error(`${failed} item${failed === 1 ? '' : 's'} could not be processed.`);
    refresh();
  };

  const bulkDeleteFacts = useMutation({
    mutationFn: async (ids: string[]) => reportBulk(await Promise.allSettled(ids.map((id) => aiKnowledgeService.deleteFact(id))), 'Deleted'),
  });

  const bulkRejectCandidates = useMutation({
    mutationFn: async (ids: string[]) =>
      reportBulk(await Promise.allSettled(ids.map((id) => aiKnowledgeService.reviewCandidate(id, { action: 'REJECT' }))), 'Rejected'),
  });

  const extractDocument = useMutation({
    mutationFn: ({ file, opts }: { file: File; opts?: ExtractFactsOptions }) =>
      aiKnowledgeService.extractFromDocument(file, opts),
    onError: (e) => toast.error(apiErrorMessage(e, 'Could not extract facts from this document')),
  });

  const batchSaveFacts = useMutation({
    mutationFn: (facts: SaveAiOfficialFact[]) => aiKnowledgeService.batchCreateFacts(facts),
    onSuccess: (saved) => {
      toast.success(`Approved and saved ${saved.length} official fact${saved.length === 1 ? '' : 's'}.`);
      refresh();
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Could not save the extracted facts')),
  });

  return { saveFact, deleteFact, review, bulkDeleteFacts, bulkRejectCandidates, extractDocument, batchSaveFacts };
};
