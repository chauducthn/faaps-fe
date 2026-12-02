// Shared types, constants, and helpers for the advisor appointment action modal.
//
// Complete and No-show updates are temporarily disabled until the backend
// supports COMPLETED / NO_SHOW and consultationSummary on the status endpoint.
// Set APPOINTMENT_RESULT_UPDATE_ENABLED = true once the backend endpoint ships.

import type { AdvisorAppointment } from '../../types/appointment';

export const APPOINTMENT_RESULT_UPDATE_ENABLED = true;

export const FEATURE_PENDING_TOOLTIP = 'This feature is being updated';

export interface AppointmentActionModalProps {
  appointment: AdvisorAppointment | null;
  onClose: () => void;
  /** Tab to show when the modal opens; defaults to the student profile. */
  initialTab?: 'profile' | 'report';
}

export type ActionMode = 'idle' | 'reject' | 'cancel' | 'noShow';

export function initialsOf(name: string | null | undefined) {
  return (name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}
