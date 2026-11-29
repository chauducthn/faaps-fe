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

/** A chat answer can run several model calls (tool calls, then the reply), so it gets more than the 30s default. */
const AI_REPLY_TIMEOUT_MS = 120_000;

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
      // An answer that runs tools (Draft, marks, roadmap) takes several model calls: allow up to two minutes.
      { headers: await getCsrfHeaders(), timeout: AI_REPLY_TIMEOUT_MS },
    );
    return data;
  },

  /**
   * Sends a message and streams the answer: {@code onText} gets the whole answer so far each time a piece
   * arrives. Resolves with the saved question and answer. Falls back to the plain request when the stream cannot
   * be opened (an expired session is then refreshed by apiClient).
   */
  sendMessageStream: async (
    conversationId: string,
    body: SendAiMessageDto,
    onText: (textSoFar: string) => void,
  ): Promise<SendAiMessageResult> => {
    const base = apiClient.defaults.baseURL ?? '/api';
    let response: Response;
    try {
      response = await fetch(`${base}/student/ai/conversations/${conversationId}/messages/stream`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', ...(await getCsrfHeaders()) },
        body: JSON.stringify(body),
      });
    } catch {
      return aiStudentService.sendMessage(conversationId, body);
    }
    if (!response.ok || !response.body) {
      return aiStudentService.sendMessage(conversationId, body);
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let text = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let cut = buffer.indexOf('\n\n');
      while (cut >= 0) {
        const block = buffer.slice(0, cut);
        buffer = buffer.slice(cut + 2);
        cut = buffer.indexOf('\n\n');
        const event = /^event: (.*)$/m.exec(block)?.[1]?.trim();
        const data = block
          .split('\n')
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trimStart())
          .join('\n');
        if (!event) continue;
        const payload = data ? JSON.parse(data) : {};
        if (event === 'delta') {
          text += payload.text ?? '';
          onText(text);
        } else if (event === 'reset') {
          text = '';
          onText(text);
        } else if (event === 'done') {
          return payload as SendAiMessageResult;
        } else if (event === 'error') {
          throw new Error(payload.message || 'Unable to send the message.');
        }
      }
    }
    throw new Error('The answer stopped before it finished. Please try again.');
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
        timeout: AI_REPLY_TIMEOUT_MS,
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
      // The plan and the per-course study guides are two parallel AI calls that can take two minutes or more.
      timeout: 300_000,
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
