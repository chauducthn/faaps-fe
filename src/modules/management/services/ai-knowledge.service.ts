import { apiClient } from '../../../shared/lib/apiClient';
import type { ApiResponse } from '../../../shared/types/api';
import type {
  AiKnowledgeCandidate,
  AiOfficialFact,
  ReviewAiKnowledgeCandidate,
  SaveAiOfficialFact,
} from '../../ai/types/ai-knowledge';

const BASE = '/admin/ai-knowledge';

export const aiKnowledgeService = {
  listFacts: async (): Promise<AiOfficialFact[]> => {
    const { data } = await apiClient.get<ApiResponse<AiOfficialFact[]>>(`${BASE}/facts`);
    return data.data ?? [];
  },
  createFact: async (body: SaveAiOfficialFact): Promise<AiOfficialFact> => {
    const { data } = await apiClient.post<ApiResponse<AiOfficialFact>>(`${BASE}/facts`, body);
    return data.data as AiOfficialFact;
  },
  updateFact: async (id: string, body: SaveAiOfficialFact): Promise<AiOfficialFact> => {
    const { data } = await apiClient.put<ApiResponse<AiOfficialFact>>(`${BASE}/facts/${id}`, body);
    return data.data as AiOfficialFact;
  },
  deleteFact: async (id: string): Promise<void> => {
    await apiClient.delete(`${BASE}/facts/${id}`);
  },
  listCandidates: async (status = 'PENDING'): Promise<AiKnowledgeCandidate[]> => {
    const { data } = await apiClient.get<ApiResponse<AiKnowledgeCandidate[]>>(`${BASE}/candidates`, {
      params: { status },
    });
    return data.data ?? [];
  },
  reviewCandidate: async (id: string, body: ReviewAiKnowledgeCandidate): Promise<AiOfficialFact | null> => {
    const { data } = await apiClient.post<ApiResponse<AiOfficialFact | null>>(`${BASE}/candidates/${id}/review`, body);
    return data.data ?? null;
  },
};
