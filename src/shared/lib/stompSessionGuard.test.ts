import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Client } from '@stomp/stompjs';

const refreshSession = vi.fn<() => Promise<boolean>>();
vi.mock('./apiClient', () => ({ refreshSession: () => refreshSession() }));

import { guardStompSession } from './stompSessionGuard';

const fakeClient = () => ({ beforeConnect: async () => {}, deactivate: vi.fn(async () => {}) }) as unknown as Client & { deactivate: ReturnType<typeof vi.fn> };

describe('guardStompSession', () => {
  beforeEach(() => refreshSession.mockReset());

  it('does not refresh before the first failure', async () => {
    const client = fakeClient();
    guardStompSession(client);
    await client.beforeConnect(client);
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it('refreshes once per failure streak, not on every retry', async () => {
    refreshSession.mockResolvedValue(true);
    const client = fakeClient();
    const guard = guardStompSession(client);
    guard.closed();
    await client.beforeConnect(client);
    guard.closed();
    await client.beforeConnect(client);
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(client.deactivate).not.toHaveBeenCalled();

    guard.connected();
    guard.closed();
    await client.beforeConnect(client);
    expect(refreshSession).toHaveBeenCalledTimes(2);
  });

  it('stops the client when the session cannot be renewed', async () => {
    refreshSession.mockResolvedValue(false);
    const client = fakeClient();
    const guard = guardStompSession(client);
    guard.closed();
    await client.beforeConnect(client);
    expect(client.deactivate).toHaveBeenCalledTimes(1);
  });
});
