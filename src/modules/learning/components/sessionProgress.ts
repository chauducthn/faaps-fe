// Pure derivation of the appointment lifecycle steps shown in the session workspace stepper.

import { formatIsoDay, formatIsoTime, toIsoLocal } from '@/shared/lib/appointmentDate';
import { CHAT_ENABLE_BEFORE_MS } from '../../appointment/utils/chatWindow';
import type { BookedAppointment } from '../../appointment/types/appointment';

export type ProgressStepState = 'done' | 'current' | 'upcoming' | 'failed';

export interface ProgressStep {
  key: 'booked' | 'confirm' | 'open' | 'session' | 'report';
  label: string;
  detail: string;
  state: ProgressStepState;
}

export type ProgressInput = Pick<
  BookedAppointment,
  'status' | 'startTime' | 'endTime' | 'createdAt' | 'confirmedAt' | 'consultationMode'
>;

const DECLINED_DETAIL: Partial<Record<string, string>> = {
  REJECTED: 'Declined by advisor',
  EXPIRED: 'Request expired before confirmation',
  CANCELLED: 'Appointment was cancelled',
};

function stamp(iso: string): string {
  return `${formatIsoDay(iso)} · ${formatIsoTime(iso)}`;
}

function confirmStep(item: ProgressInput): ProgressStep {
  const status = String(item.status);
  const base = { key: 'confirm' as const, label: 'Advisor confirmation' };
  if (status === 'PENDING') return { ...base, detail: 'Waiting for the advisor to accept', state: 'current' };
  const declined = DECLINED_DETAIL[status];
  // A cancellation after confirmation keeps this step done; only the later steps fail.
  if (declined && !(status === 'CANCELLED' && item.confirmedAt)) return { ...base, detail: declined, state: 'failed' };
  return { ...base, detail: item.confirmedAt ? `Confirmed ${stamp(item.confirmedAt)}` : 'Accepted', state: 'done' };
}

/** Builds the ordered lifecycle steps; exactly one step is current unless the flow ended or failed. */
export function buildSessionProgress(item: ProgressInput, nowMs: number): ProgressStep[] {
  const status = String(item.status);
  const isChat = item.consultationMode?.toUpperCase() === 'CHAT';
  const startMs = new Date(item.startTime).getTime();
  const endMs = new Date(item.endTime).getTime();
  const openMs = isChat ? startMs - CHAT_ENABLE_BEFORE_MS : startMs;

  const confirm = confirmStep(item);
  const blocked = confirm.state !== 'done' || status === 'CANCELLED';
  const finished = status === 'AWAITING_REPORT' || status === 'COMPLETED' || status === 'NO_SHOW';
  const timeState = (fromMs: number, toMs: number): ProgressStepState => {
    if (blocked) return status === 'CANCELLED' && confirm.state === 'done' ? 'failed' : 'upcoming';
    if (finished || nowMs > toMs) return 'done';
    return nowMs >= fromMs ? 'current' : 'upcoming';
  };

  const sessionState: ProgressStepState = status === 'NO_SHOW' ? 'failed' : timeState(startMs, endMs);
  let reportState: ProgressStepState = 'upcoming';
  if (status === 'COMPLETED') reportState = 'done';
  else if (status === 'AWAITING_REPORT') reportState = 'current';

  return [
    {
      key: 'booked',
      label: 'Booked',
      detail: item.createdAt ? stamp(item.createdAt) : 'Request sent',
      state: 'done',
    },
    confirm,
    {
      key: 'open',
      label: isChat ? 'Chat opens' : 'Session access opens',
      detail: Number.isNaN(openMs) ? '—' : stamp(toIsoLocal(new Date(openMs))),
      // Confirmed but not started yet: waiting for access to open is the step in focus.
      state: timeState(Number.NEGATIVE_INFINITY, startMs),
    },
    {
      key: 'session',
      label: 'Consultation',
      detail: status === 'NO_SHOW' ? 'Marked as no-show' : `${formatIsoTime(item.startTime)} – ${formatIsoTime(item.endTime)}`,
      state: sessionState,
    },
    {
      key: 'report',
      label: 'Report & rating',
      detail: reportState === 'current' ? 'Advisor is writing the report' : 'Summary and feedback after the session',
      state: reportState,
    },
  ];
}
