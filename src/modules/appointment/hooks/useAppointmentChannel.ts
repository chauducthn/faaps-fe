import { useEffect, useState } from 'react';
import { Client } from '@stomp/stompjs';
import { useQueryClient } from '@tanstack/react-query';
import type { AppointmentChatMessage } from '../services/appointmentService';

export const appointmentChatKey = (id: string) => ['appointment-chat', id] as const;

export function useAppointmentChannel(id: string | null) {
  const queryClient = useQueryClient();
  const [aiTyping, setAiTyping] = useState(false);

  useEffect(() => {
    if (!id) return;
    const client = new Client({
      brokerURL: `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`,
      reconnectDelay: 5000,
    });
    client.onConnect = () => {
      client.subscribe('/user/queue/appointments', (frame) => {
        try {
          const event = JSON.parse(frame.body) as { appointmentId?: string; type?: string; message?: AppointmentChatMessage };
          if (event.appointmentId !== id) return;
          if (event.type === 'ai_typing') { setAiTyping(true); return; }
          if (!event.message) return;
          if (event.message.senderRole === 'AI') setAiTyping(false);
          queryClient.setQueryData<AppointmentChatMessage[]>(appointmentChatKey(id), (current = []) =>
            current.some((item) => item.id === event.message?.id) ? current : [...current, event.message!]);
        } catch {
          queryClient.invalidateQueries({ queryKey: appointmentChatKey(id) });
        }
      });
    };
    client.activate();
    return () => { void client.deactivate(); };
  }, [id, queryClient]);
  return aiTyping;
}
