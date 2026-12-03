import { useEffect, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import { useQueryClient } from '@tanstack/react-query';
import { guardStompSession } from '@/shared/lib/stompSessionGuard';
import type { AppointmentChatMessage } from '../services/appointmentService';

export const appointmentChatKey = (id: string) => ['appointment-chat', id] as const;

export interface TypingParticipant {
  senderRole: 'STUDENT' | 'ADVISOR';
  senderName: string | null;
  senderAvatarUrl: string | null;
}

export interface StreamingAiMessage {
  id: string;
  content: string;
}

export interface AppointmentChannelState {
  connected: boolean;
  aiTyping: boolean;
  streamingAiMessage: StreamingAiMessage | null;
  typingUser: TypingParticipant | null;
  latestAiMessageId: string | null;
}

interface AppointmentSocketEvent {
  appointmentId?: string;
  type?: string;
  messageId?: string;
  delta?: string;
  message?: AppointmentChatMessage;
  typing?: boolean;
  senderRole?: 'STUDENT' | 'ADVISOR';
  senderName?: string | null;
  senderAvatarUrl?: string | null;
  /** Final status carried by session_ended (COMPLETED or NO_SHOW). */
  status?: string;
}

const TYPING_TIMEOUT_MS = 5_000;
const AI_TYPING_TIMEOUT_MS = 60_000;
const RECONNECT_DELAYS_MS = [3_000, 6_000, 10_000, 15_000] as const;

export function useAppointmentChannel(
  id: string | null,
  onSessionEnded?: (status?: string) => void,
): AppointmentChannelState {
  const queryClient = useQueryClient();
  const onSessionEndedRef = useRef(onSessionEnded);
  onSessionEndedRef.current = onSessionEnded;
  const [connected, setConnected] = useState(false);
  const [aiTyping, setAiTyping] = useState(false);
  const [streamingAiMessage, setStreamingAiMessage] = useState<StreamingAiMessage | null>(null);
  const [typingUser, setTypingUser] = useState<TypingParticipant | null>(null);
  const [latestAiMessageId, setLatestAiMessageId] = useState<string | null>(null);
  const typingTimer = useRef<number | null>(null);
  const aiTimer = useRef<number | null>(null);
  const streamedMessageIdRef = useRef<string | null>(null);

  useEffect(() => {
    setConnected(false);
    setAiTyping(false);
    setStreamingAiMessage(null);
    setTypingUser(null);
    setLatestAiMessageId(null);
    streamedMessageIdRef.current = null;
    if (!id) return;

    const clearTypingTimer = () => {
      if (typingTimer.current !== null) {
        window.clearTimeout(typingTimer.current);
        typingTimer.current = null;
      }
    };
    const clearAiTimer = () => {
      if (aiTimer.current !== null) {
        window.clearTimeout(aiTimer.current);
        aiTimer.current = null;
      }
    };

    const client = new Client({
      brokerURL: `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`,
      reconnectDelay: 3000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
    });

    let consecutiveFailures = 0;
    const session = guardStompSession(client);

    client.onConnect = () => {
      consecutiveFailures = 0;
      session.connected();
      setConnected(true);
      queryClient.invalidateQueries({ queryKey: appointmentChatKey(id) });
      client.subscribe('/user/queue/appointments', (frame) => {
        try {
          const event = JSON.parse(frame.body) as AppointmentSocketEvent;
          if (event.appointmentId !== id) return;

          if (event.type === 'ai_typing') {
            setAiTyping(true);
            clearAiTimer();
            aiTimer.current = window.setTimeout(() => {
              setAiTyping(false);
              setStreamingAiMessage(null);
            }, AI_TYPING_TIMEOUT_MS);
            return;
          }

          if (event.type === 'ai_delta' && event.delta) {
            const msgId = event.messageId ?? 'streaming-ai';
            streamedMessageIdRef.current = msgId;
            setAiTyping(false);
            setStreamingAiMessage((current) =>
              current && current.id === msgId
                ? { id: msgId, content: current.content + event.delta! }
                : { id: msgId, content: event.delta! },
            );
            clearAiTimer();
            aiTimer.current = window.setTimeout(() => {
              setAiTyping(false);
              setStreamingAiMessage(null);
            }, AI_TYPING_TIMEOUT_MS);
            return;
          }

          if (event.type === 'ai_reset') {
            streamedMessageIdRef.current = null;
            setStreamingAiMessage(null);
            setAiTyping(true);
            return;
          }

          if (event.type === 'typing') {
            clearTypingTimer();
            if (!event.typing) {
              setTypingUser(null);
              return;
            }
            setTypingUser({
              senderRole: event.senderRole ?? 'ADVISOR',
              senderName: event.senderName ?? null,
              senderAvatarUrl: event.senderAvatarUrl ?? null,
            });
            typingTimer.current = window.setTimeout(() => setTypingUser(null), TYPING_TIMEOUT_MS);
            return;
          }

          if (event.type === 'session_ended') {
            clearTypingTimer();
            clearAiTimer();
            setTypingUser(null);
            setAiTyping(false);
            setStreamingAiMessage(null);
            queryClient.invalidateQueries({ queryKey: ['appointments'] });
            queryClient.invalidateQueries({ queryKey: ['advisor', 'appointments'] });
            queryClient.invalidateQueries({ queryKey: appointmentChatKey(id) });
            onSessionEndedRef.current?.(event.status);
            return;
          }

          if (!event.message) return;
          if (event.message.senderRole === 'AI') {
            clearAiTimer();
            setAiTyping(false);
            const alreadyStreamed = streamedMessageIdRef.current === event.message.id;
            streamedMessageIdRef.current = null;
            setStreamingAiMessage(null);
            setLatestAiMessageId(alreadyStreamed ? null : event.message.id);
          } else {
            clearTypingTimer();
            setTypingUser(null);
          }

          queryClient.setQueryData<AppointmentChatMessage[]>(appointmentChatKey(id), (current = []) =>
            current.some((item) => item.id === event.message?.id) ? current : [...current, event.message!],
          );
        } catch {
          queryClient.invalidateQueries({ queryKey: appointmentChatKey(id) });
        }
      });
    };

    client.onDisconnect = () => setConnected(false);
    client.onWebSocketClose = () => {
      setConnected(false);
      session.closed();
      consecutiveFailures += 1;
      const delay = RECONNECT_DELAYS_MS[Math.min(consecutiveFailures - 1, RECONNECT_DELAYS_MS.length - 1)];
      client.reconnectDelay = delay;
    };
    client.onStompError = () => {
      setConnected(false);
    };

    const ensureConnected = () => {
      if (!client.connected && !client.active) {
        consecutiveFailures = 0;
        session.reset();
        client.reconnectDelay = RECONNECT_DELAYS_MS[0];
        client.activate();
      }
    };
    const onVisibility = () => { if (document.visibilityState === 'visible') ensureConnected(); };
    window.addEventListener('online', ensureConnected);
    document.addEventListener('visibilitychange', onVisibility);
    client.activate();
    return () => {
      window.removeEventListener('online', ensureConnected);
      document.removeEventListener('visibilitychange', onVisibility);
      clearTypingTimer();
      clearAiTimer();
      void client.deactivate();
    };
  }, [id, queryClient]);

  return { connected, aiTyping, streamingAiMessage, typingUser, latestAiMessageId };
}
