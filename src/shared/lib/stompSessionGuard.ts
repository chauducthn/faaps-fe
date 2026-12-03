import type { Client } from '@stomp/stompjs';
import { refreshSession } from './apiClient';

/**
 * Recovers a STOMP client from an expired session cookie without hammering /auth/refresh.
 *
 * A failed handshake usually means the session cookie expired (or the backend restarted and lost it), and the
 * handshake cannot go through the axios 401 interceptor. So after a failure the session is renewed once before the
 * next attempt. The refresh token rotates on every use and a stale one clears the cookie, so it is never renewed
 * again until the socket has connected: further retries reuse the renewed session. When renewal fails the user is
 * signed out, so the client stops; the next API call takes them to the login page.
 *
 * Call `connected()` from onConnect and `closed()` from onWebSocketClose.
 */
export function guardStompSession(client: Client) {
  let failed = false;
  let renewed = false;

  client.beforeConnect = async () => {
    if (!failed || renewed) return;
    renewed = true;
    if (!(await refreshSession())) await client.deactivate();
  };

  return {
    connected: () => {
      failed = false;
      renewed = false;
    },
    closed: () => {
      failed = true;
    },
    /** Starts over, e.g. when the page becomes visible again and the client is re-activated. */
    reset: () => {
      failed = false;
      renewed = false;
    },
  };
}
