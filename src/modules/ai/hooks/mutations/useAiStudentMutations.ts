// src/hooks/mutations/useAiStudentMutations.ts
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { aiStudentService } from '../../services/aiStudentService';
import { apiErrorMessage } from '../../../../shared/lib/apiError';
import { AI_STUDENT_QUERY_KEYS } from '../queries/useAiStudentQueries';
import type {
  AiChatMessage,
  AiConversation,
  AiMessageFeedbackDto,
  CreateAiConversationDto,
  GenerateRoadmapDto,
  RoadmapVersionKind,
  SaveCustomRoadmapDto,
  SendAiMessageDto,
} from '../../types/ai-student';

/** Tạo hội thoại chat mới. */
export const useCreateAiConversation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateAiConversationDto = {}) =>
      aiStudentService.createConversation(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AI_STUDENT_QUERY_KEYS.conversations });
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Unable to create a new conversation.'));
    },
  });
};

/** Deletes a chat: it leaves the list at once, and its cached messages are dropped. */
export const useDeleteAiConversation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (conversationId: string) => aiStudentService.deleteConversation(conversationId),
    onSuccess: (_data, conversationId) => {
      queryClient.setQueryData<AiConversation[]>(AI_STUDENT_QUERY_KEYS.conversations, (old) =>
        old?.filter((c) => c.id !== conversationId),
      );
      queryClient.removeQueries({ queryKey: AI_STUDENT_QUERY_KEYS.messages(conversationId) });
      // No toast: the row leaving the list is the confirmation.
      queryClient.invalidateQueries({ queryKey: AI_STUDENT_QUERY_KEYS.conversations });
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Unable to delete this chat.'));
    },
  });
};

/** Gửi tin nhắn (có thể kèm file/ảnh) — backend trả về cặp USER + ASSISTANT. */
export const useSendAiMessage = (conversationId: string | null) => {
  const queryClient = useQueryClient();
  // The answer as it is being written (streamed); empty until the first piece arrives.
  const [streamText, setStreamText] = useState('');

  const mutation = useMutation({
    mutationFn: (input: SendAiMessageDto & { conversationId?: string; file?: File | null }) => {
      const targetId = input.conversationId ?? conversationId;
      setStreamText('');
      if (input.file) {
        return aiStudentService.sendMessageWithAttachment(targetId as string, input.content, input.file,
          input.currentPage);
      }
      return aiStudentService.sendMessageStream(
        targetId as string,
        { content: input.content, currentPage: input.currentPage },
        setStreamText,
      );
    },
    onSettled: () => setStreamText(''),
    onSuccess: (data, variables) => {
      const targetId = variables.conversationId ?? conversationId ?? '';
      // Put the saved question and answer in the thread right away: the pending bubble disappears when the
      // request ends, and waiting for the refetch would leave the student's message missing for a moment.
      queryClient.setQueryData<AiChatMessage[]>(AI_STUDENT_QUERY_KEYS.messages(targetId), (old = []) => {
        const added = [data.userMessage, data.assistantMessage].filter(Boolean);
        const ids = new Set(added.map((m) => m.id));
        return [...old.filter((m) => !ids.has(m.id)), ...added];
      });
      queryClient.invalidateQueries({
        queryKey: AI_STUDENT_QUERY_KEYS.messages(targetId),
      });
      queryClient.invalidateQueries({ queryKey: AI_STUDENT_QUERY_KEYS.conversations });
      if (variables.file) {
        queryClient.invalidateQueries({ queryKey: ['student'] });
      }
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Unable to send the message.'));
    },
  });
  return { ...mutation, streamText };
};

const APPLIED_MESSAGE: Record<string, string> = {
  ROADMAP: 'Your roadmap was updated. You can switch back on the Study Journey page.',
  DRAFT: 'Your Draft was updated. Open Curriculum Courses to see it.',
  GRADES: 'Your marks were saved. Open Course Learning Plan to see them.',
  TASKS: 'The tasks were added to your Course Learning Plan.',
};

/** Data an applied proposal changes, refreshed so every page shows it at once. */
const STALE_AFTER_APPLY = [
  ['student', 'curriculum-block-plan'],
  ['student', 'course-grades'],
  ['student', 'course-plans'],
  ['student', 'transcript'],
  ['student', 'progress'],
  ['student', 'curriculum-courses'],
] as const;

/** Applies (roadmap, Draft or marks, depending on its kind) or dismisses an AI proposal. */
export const useDecideAiProposal = (conversationId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'apply' | 'dismiss' }) =>
      aiStudentService.decideProposal(id, decision),
    onSuccess: (proposal) => {
      queryClient.setQueryData<AiChatMessage[]>(AI_STUDENT_QUERY_KEYS.messages(conversationId), (old) =>
        old?.map((m) => (m.proposal?.id === proposal.id ? { ...m, proposal } : m)),
      );
      queryClient.invalidateQueries({ queryKey: AI_STUDENT_QUERY_KEYS.roadmap });
      if (proposal.status === 'APPLIED') {
        for (const queryKey of STALE_AFTER_APPLY) queryClient.invalidateQueries({ queryKey: [...queryKey] });
        toast.success(APPLIED_MESSAGE[proposal.kind ?? 'ROADMAP'] ?? APPLIED_MESSAGE.ROADMAP);
      }
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Unable to update this proposal.'));
    },
  });
};

/** Đánh giá câu trả lời của AI (hữu ích / không hữu ích). */
export const useSendAiFeedback = (conversationId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ messageId, body }: { messageId: string; body: AiMessageFeedbackDto }) =>
      aiStudentService.sendFeedback(messageId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: AI_STUDENT_QUERY_KEYS.messages(conversationId ?? ''),
      });
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Unable to submit feedback.'));
    },
  });
};

/** Yêu cầu AI sinh lại lộ trình học (JSON cấu trúc). */
export const useGenerateRoadmap = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: GenerateRoadmapDto = {}) => aiStudentService.generateRoadmap(body),
    onSuccess: () => {
      toast.success('A new study roadmap has been generated');
      queryClient.invalidateQueries({ queryKey: AI_STUDENT_QUERY_KEYS.roadmap });
      // The roadmap the student follows shapes their Draft and plan terms: show the new placements.
      queryClient.invalidateQueries({ queryKey: ['student', 'curriculum-block-plan'] });
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Unable to generate a study roadmap.'));
    },
  });
};

/** Rebuilds the system plan, then asks the AI to improve it. Invalidates every roadmap query. */
export const useGenerateAiRoadmap = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: GenerateRoadmapDto = {}) => aiStudentService.generateAiRoadmap(body),
    onSuccess: () => {
      toast.success('The AI version of your roadmap is ready');
      queryClient.invalidateQueries({ queryKey: AI_STUDENT_QUERY_KEYS.roadmap });
      // The roadmap the student follows shapes their Draft and plan terms: show the new placements.
      queryClient.invalidateQueries({ queryKey: ['student', 'curriculum-block-plan'] });
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'The AI could not improve your roadmap. Try again.'));
    },
  });
};

/** Saves the student's own arrangement; it becomes the version they follow. */
export const useSaveCustomRoadmap = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: SaveCustomRoadmapDto) => aiStudentService.saveCustomRoadmap(body),
    onSuccess: () => {
      toast.success('Your custom roadmap is saved and in use');
      queryClient.invalidateQueries({ queryKey: AI_STUDENT_QUERY_KEYS.roadmap });
      // The roadmap the student follows shapes their Draft and plan terms: show the new placements.
      queryClient.invalidateQueries({ queryKey: ['student', 'curriculum-block-plan'] });
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Unable to save your custom roadmap.'));
    },
  });
};

/** Makes a version the one the student follows. */
export const useSelectRoadmapVersion = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (kind: RoadmapVersionKind) => aiStudentService.selectRoadmapVersion(kind),
    onSuccess: (versions) => {
      queryClient.setQueryData(AI_STUDENT_QUERY_KEYS.roadmapVersions, versions);
      queryClient.invalidateQueries({ queryKey: AI_STUDENT_QUERY_KEYS.roadmap });
      // The roadmap the student follows shapes their Draft and plan terms: show the new placements.
      queryClient.invalidateQueries({ queryKey: ['student', 'curriculum-block-plan'] });
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Unable to switch the roadmap version.'));
    },
  });
};
