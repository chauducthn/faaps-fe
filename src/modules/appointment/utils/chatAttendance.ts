// Chat attendance: the student's first message is the proof they joined (late arrivals still count).

import type { AppointmentChatMessage } from '../services/appointmentService';

export interface StudentAttendance {
  joined: boolean;
  /** Whole minutes after the scheduled start of the first student message; 0 when on time or early. */
  lateMinutes: number;
}

export function studentAttendance(
  messages: readonly Pick<AppointmentChatMessage, 'senderRole' | 'createdAt'>[],
  startIso: string,
): StudentAttendance {
  const startMs = new Date(startIso).getTime();
  let firstMs: number | null = null;
  for (const msg of messages) {
    if (msg.senderRole !== 'STUDENT') continue;
    const at = new Date(msg.createdAt).getTime();
    if (Number.isNaN(at)) continue;
    if (firstMs === null || at < firstMs) firstMs = at;
  }
  if (firstMs === null) return { joined: false, lateMinutes: 0 };
  if (Number.isNaN(startMs)) return { joined: true, lateMinutes: 0 };
  return { joined: true, lateMinutes: Math.max(0, Math.floor((firstMs - startMs) / 60_000)) };
}
