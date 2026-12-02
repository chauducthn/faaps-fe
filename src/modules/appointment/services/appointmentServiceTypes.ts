// Shared API response and input types for appointmentService.

export interface AppointmentChatMessage {
  id: string;
  appointmentId: string;
  senderUserId: string | null;
  senderRole: 'STUDENT' | 'ADVISOR' | 'AI';
  senderName: string | null;
  senderAvatarUrl?: string | null;
  invokedByUserId: string | null;
  content: string;
  createdAt: string;
}

export interface AppointmentActionItem {
  content: string;
  dueDate: string;
  id?: string;
}

export interface AppointmentReportInput {
  summary: string;
  outcome: string;
  internalNote: string;
  actionItems: AppointmentActionItem[];
}

export interface AppointmentReport extends Omit<AppointmentReportInput, 'outcome' | 'internalNote'> {
  id?: string;
  sessionId: string;
  outcome?: string | null;
  internalNote?: string | null;
}

export interface AppointmentRatingInput {
  overall: number;
  criterion1: number;
  criterion2: number;
  criterion3: number;
  comment: string;
}

export interface AppointmentRating extends AppointmentRatingInput {
  id: string;
  raterUserId: string;
  raterRole: 'STUDENT' | 'ADVISOR';
  createdAt: string;
}

export interface AppointmentRatings {
  myRating: AppointmentRating | null;
  counterpartRating: AppointmentRating | null;
}

export interface GoogleCalendarStatus {
  configured: boolean;
  connected: boolean;
  fallbackAvailable?: boolean;
  googleEmail: string;
}

export interface AppointmentChatLiveStatus {
  typingUser: {
    senderRole: 'STUDENT' | 'ADVISOR';
    senderName: string | null;
    senderAvatarUrl: string | null;
  } | null;
  aiTyping: boolean;
  streamingAiMessage: { id: string; content: string } | null;
}
