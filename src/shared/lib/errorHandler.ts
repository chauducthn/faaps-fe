// src/lib/errorHandler.ts
import { AxiosError } from 'axios';
import { toast } from 'sonner';
import { ApiErrorResponse } from '../types/api';
import { SESSION_EXPIRED_URL } from './authErrors';

// '/major-groups': the Major Group dropdowns say themselves when the list cannot be loaded.
const SUPPRESSED_PATHS = ['/auth/me', '/auth/csrf', '/major-groups'];

// Cooldown so the same error doesn't spam as a stack of identical toasts
// when several requests fail back-to-back (e.g. parallel queries on a 5xx).
const RECENT_TOAST = new Map<string, number>();
const TOAST_COOLDOWN_MS = 1500;

const isSuppressed = (url?: string) =>
  !!url && SUPPRESSED_PATHS.some((p) => url.includes(p));

const showError = (id: string, message: string) => {
  const now = Date.now();
  const last = RECENT_TOAST.get(id) ?? 0;
  if (now - last < TOAST_COOLDOWN_MS) return;
  RECENT_TOAST.set(id, now);
  toast.error(message, { id });
};

/**
 * 401s the app expects and handles itself: the boot-time /auth/me probe and a refresh attempt without a valid
 * refresh cookie both just mean "not signed in", so they are not logged as errors.
 */
const isExpectedAuthMiss = (error: unknown) => {
  if (!error || typeof error !== 'object' || !('isAxiosError' in error)) return false;
  const { response, config } = error as AxiosError;
  return response?.status === 401 && !!config?.url && /\/auth\/(me|refresh)(\?|$)/.test(config.url);
};

export const handleApiError = (error: unknown) => {
  if (import.meta.env.DEV && !isExpectedAuthMiss(error)) console.error('[API Error]:', error);

  if (error && typeof error === 'object' && 'isAxiosError' in error) {
    const axiosError = error as AxiosError<ApiErrorResponse>;
    const status = axiosError.response?.status;
    const errorData = axiosError.response?.data;
    const requestUrl = axiosError.config?.url;
    const errorMessage = String(axiosError.message ?? '').toLowerCase();

    // Silent auth bootstrap: when the app boots and there's no session yet,
    // /auth/me returns 401. That is expected - never surface it as a toast.
    if (isSuppressed(requestUrl)) {
      return errorData;
    }

    if (status === 401 && requestUrl?.startsWith('/auth/')) {
      return;
    }

    if (status === 400) {
      return errorData;
    }

    // The session ended and could not be refreshed: leave the screen and explain why on the login page.
    if (status === 401) {
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign(SESSION_EXPIRED_URL);
      }
      return;
    }

    // The request took too long (client-side timeout). The server may still be working on it.
    if (
      axiosError.code === 'ECONNABORTED' ||
      axiosError.code === 'ETIMEDOUT' ||
      errorMessage.includes('timeout')
    ) {
      showError('http:timeout', 'The server took too long to respond. Please try again.');
      return errorData;
    }

    // Spring endpoints reply with { error }, the shared contract uses { message }.
    const serverMessage = errorData?.message ?? (errorData as { error?: string } | undefined)?.error;
    if (serverMessage) {
      showError(`server:${serverMessage}`, serverMessage);
      return errorData;
    }

    switch (status) {
      case 403:
        showError('auth:403', 'You do not have permission to do this.');
        break;
      case 404:
        showError('http:404', 'Resource not found.');
        break;
      case 500:
        showError('http:500', 'Server error (500). Please try again later.');
        break;
      default:
        showError('http:network', 'Cannot reach the server. Please check your connection.');
    }
    return;
  }

  showError('http:unknown', 'An unexpected error occurred.');
};
