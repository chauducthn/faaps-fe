// src/services/aiStudentService.ts
// API cho Sprint 3: Chat AI + Lộ trình học phía sinh viên.
// Uses the real Student AI backend endpoints.

import { apiClient } from '../../../shared/lib/apiClient';
import { getCsrfHeaders } from '../../../shared/lib/csrf';
import type {
  AiPlanProposal,
  AiChatMessage,
  AiConversation,
  AiMessageFeedbackDto,
  CreateAiConversationDto,
  GenerateRoadmapDto,
  RoadmapVersionKind,
  RoadmapVersions,
  SaveCustomRoadmapDto,
  SendAiMessageDto,
  SendAiMessageResult,
  StudyRoadmap,
} from '../types/ai-student';

export const aiStudentService = {
  /** Danh sách hội thoại chat AI của chính sinh viên. */
  listConversations: async (): Promise<AiConversation[]> => {
    const { data } = await apiClient.get<AiConversation[]>('/student/ai/conversations');
    return data ?? [];
  },

  /** Tạo hội thoại mới. */
  createConversation: async (body: CreateAiConversationDto = {}): Promise<AiConversation> => {
    const { data } = await apiClient.post<AiConversation>('/student/ai/conversations', body, {
      headers: await getCsrfHeaders(),
    });
    return data;
  },

  /** Deletes a chat and its messages (a chat under admin review is only hidden). */
  deleteConversation: async (conversationId: string): Promise<void> => {
    await apiClient.delete(`/student/ai/conversations/${conversationId}`, { headers: await getCsrfHeaders() });
  },

  /** Tin nhắn trong một hội thoại. */
  getMessages: async (conversationId: string): Promise<AiChatMessage[]> => {
    const { data } = await apiClient.get<AiChatMessage[]>(
      `/student/ai/conversations/${conversationId}/messages`,
    );
    return data ?? [];
  },

  /** Gửi tin nhắn — backend lưu tin USER, gọi SDK AI rồi trả về cả cặp USER + ASSISTANT. */
  sendMessage: async (
    conversationId: string,
    body: SendAiMessageDto,
  ): Promise<SendAiMessageResult> => {
    const { data } = await apiClient.post<SendAiMessageResult>(
      `/student/ai/conversations/${conversationId}/messages`,
      body,
      { headers: await getCsrfHeaders() },
    );
    return data;
  },

  /** Gửi tin nhắn kèm file/ảnh (bảng điểm Excel/CSV/PDF/ảnh...) để AI đọc và cập nhật profile nếu được yêu cầu. */
  sendMessageWithAttachment: async (
    conversationId: string,
    content: string,
    file: File,
    currentPage?: string,
  ): Promise<SendAiMessageResult> => {
    const formData = new FormData();
    formData.append('content', content);
    formData.append('file', file);
    if (currentPage) formData.append('currentPage', currentPage);
    const { data } = await apiClient.post<SendAiMessageResult>(
      `/student/ai/conversations/${conversationId}/messages/upload`,
      formData,
      {
        headers: {
          ...(await getCsrfHeaders()),
          'Content-Type': 'multipart/form-data',
        },
      },
    );
    return data;
  },

  /** Đánh giá câu trả lời (was_helpful + feedback). */
  sendFeedback: async (
    messageId: string,
    body: AiMessageFeedbackDto,
  ): Promise<{ updated: boolean }> => {
    const { data } = await apiClient.patch<{ updated: boolean }>(
      `/student/ai/messages/${messageId}/feedback`,
      body,
      { headers: await getCsrfHeaders() },
    );
    return data;
  },

  /** Lộ trình học hiện tại (null nếu AI chưa sinh lần nào). */
  getRoadmap: async (): Promise<StudyRoadmap | null> => {
    const { data } = await apiClient.get<StudyRoadmap | null>('/student/ai/roadmap');
    return data ?? null;
  },

  /** Yêu cầu AI sinh lại lộ trình từ JSON cấu trúc. */
  generateRoadmap: async (body: GenerateRoadmapDto = {}): Promise<StudyRoadmap> => {
    const { data } = await apiClient.post<StudyRoadmap>('/student/ai/roadmap', body, {
      headers: await getCsrfHeaders(),
    });
    return data;
  },

  /** The SYSTEM, AI and CUSTOM roadmap versions and the one the student follows. */
  getRoadmapVersions: async (): Promise<RoadmapVersions> => {
    const { data } = await apiClient.get<RoadmapVersions>('/student/ai/roadmap/versions');
    return data;
  },

  /** Rebuilds the system plan for these goals, then asks the AI to improve it. */
  generateAiRoadmap: async (body: GenerateRoadmapDto = {}): Promise<StudyRoadmap> => {
    const { data } = await apiClient.post<StudyRoadmap>('/student/ai/roadmap/ai', body, {
      headers: await getCsrfHeaders(),
      // The AI call can take up to a minute.
      timeout: 120_000,
    });
    return data;
  },

  saveCustomRoadmap: async (body: SaveCustomRoadmapDto): Promise<StudyRoadmap> => {
    const { data } = await apiClient.put<StudyRoadmap>('/student/ai/roadmap/custom', body, {
      headers: await getCsrfHeaders(),
    });
    return data;
  },

  /** Applies or dismisses a roadmap change the AI advisor proposed. */
  decideProposal: async (id: string, decision: 'apply' | 'dismiss'): Promise<AiPlanProposal> => {
    const { data } = await apiClient.post<AiPlanProposal>(`/student/ai/proposals/${id}/${decision}`, undefined, {
      headers: await getCsrfHeaders(),
    });
    return data;
  },

  selectRoadmapVersion: async (kind: RoadmapVersionKind): Promise<RoadmapVersions> => {
    const { data } = await apiClient.put<RoadmapVersions>('/student/ai/roadmap/active', { kind }, {
      headers: await getCsrfHeaders(),
    });
    return data;
  },
};
