// State and actions for advisor ticket handling: claim, schedule appointment, or respond with a comment (resolve/reject).

import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiMessage } from '../../../shared/lib/apiMessage';
import { useAuth } from '../../auth/stores/useAuth';
import { advisorService } from '../services/advisorService';
import type { AdvisingRequest } from '../types/advising';

export const MAX_TICKET_COMMENT = 10000;
export type TicketDecision = 'resolve' | 'reject';

const DECISIONS = {
  resolve: {
    status: 'RESOLVED',
    missing: 'Write a comment for the student before resolving this ticket.',
    done: 'Response sent and ticket resolved',
  },
  reject: {
    status: 'REJECTED',
    missing: 'Provide a reason before rejecting this ticket.',
    done: 'Ticket rejected',
  },
} as const;

export function useAdvisorTicket(request: AdvisingRequest | null) {
  const queryClient = useQueryClient();
  const currentUserId = useAuth((state) => state.user?.id);
  const requestId = request?.id ?? null;
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState('');
  const [busy, setBusy] = useState<'claim' | TicketDecision | null>(null);

  const detail = useQuery({
    queryKey: ['advisor', 'advising-requests', 'detail', requestId],
    queryFn: () => advisorService.getRequestDetail(requestId as string),
    enabled: !!requestId,
  });

  useEffect(() => {
    setComment('');
    setCommentError('');
  }, [requestId]);

  const live = detail.data?.request ?? request;
  const isMine = useMemo(() => {
    if (!live) return false;
    if (live.participatedByMe === true) return true;
    return !!live.advisorId && !!currentUserId && live.advisorId === currentUserId;
  }, [live, currentUserId]);

  const run = async (kind: NonNullable<typeof busy>, action: () => Promise<unknown>, after?: () => void) => {
    if (!requestId || busy) return;
    setBusy(kind);
    try {
      await action();
      after?.();
      await queryClient.invalidateQueries({ queryKey: ['advisor'] });
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const claim = () =>
    run('claim', () => advisorService.claimRequest(requestId as string), () =>
      toast.success('Ticket claimed', { description: 'Leave a written comment or schedule an appointment.' }),
    );

  const respond = (kind: TicketDecision) => {
    const text = comment.trim();
    const config = DECISIONS[kind];
    if (!text) {
      setCommentError(config.missing);
      return;
    }
    if (text.length > MAX_TICKET_COMMENT) {
      setCommentError('Comment is too long.');
      return;
    }
    const body = { status: config.status, resolutionSummary: text };
    return run(kind, () => advisorService.updateRequestStatus(requestId as string, body), () => {
      toast.success(config.done, { description: 'The student has been notified.' });
      setComment('');
      setCommentError('');
    });
  };

  const legacyComment = useMemo(() => {
    if (live?.resolutionSummary) return null;
    const msgs = detail.data?.messages ?? [];
    for (let i = msgs.length - 1; i >= 0; i -= 1) {
      if (!msgs[i].internal && msgs[i].senderId !== live?.studentId) return msgs[i].content;
    }
    return null;
  }, [live?.resolutionSummary, live?.studentId, detail.data?.messages]);

  return {
    detail,
    live,
    legacyComment,
    isMine,
    comment: {
      value: comment,
      error: commentError,
      set: (v: string) => {
        setComment(v);
        setCommentError('');
      },
    },
    busy,
    claim,
    respond,
    refresh: () => queryClient.invalidateQueries({ queryKey: ['advisor'] }),
  };
}
