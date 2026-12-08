import { apiClient } from '../../../shared/lib/apiClient';
import type { ApiResponse } from '../../../shared/types/api';
import type {
  AiKnowledgeCandidate,
  AiOfficialFact,
  ExtractedFactsPreview,
  ExtractFactsOptions,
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
  extractFromDocument: async (file: File, opts?: ExtractFactsOptions): Promise<ExtractedFactsPreview> => {
    const form = new FormData();
    form.append('file', file);
    const params: Record<string, string> = {};
    if (opts?.sourceUrl?.trim()) params.sourceUrl = opts.sourceUrl.trim();
    if (opts?.effectiveFrom?.trim()) params.effectiveFrom = opts.effectiveFrom.trim();
    if (opts?.validUntil?.trim()) params.validUntil = opts.validUntil.trim();
    if (opts?.defaultCategory) params.defaultCategory = opts.defaultCategory;
    const { data } = await apiClient.post<ApiResponse<ExtractedFactsPreview>>(`${BASE}/extract`, form, {
      params,
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 65000,
    });
    return data.data as ExtractedFactsPreview;
  },
  batchCreateFacts: async (facts: SaveAiOfficialFact[]): Promise<AiOfficialFact[]> => {
    const { data } = await apiClient.post<ApiResponse<AiOfficialFact[]>>(`${BASE}/facts/batch`, { facts });
    return data.data ?? [];
  },
};
