import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../shared/lib/csrf', () => ({ getCsrfHeaders: async () => ({ 'X-XSRF-TOKEN': 't' }) }));

import { aiStudentService } from './aiStudentService';

const sse = (chunks: string[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      const enc = new TextEncoder();
      chunks.forEach((c) => controller.enqueue(enc.encode(c)));
      controller.close();
    },
  });

describe('aiStudentService.sendMessageStream', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('passes the answer on as it arrives and resolves with the saved messages', async () => {
    const done = { userMessage: { id: 'u' }, assistantMessage: { id: 'a', content: 'ECI101 is 9.1.' } };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          sse([
            'event: delta\ndata: {"text":"Let me "}\n\n',
            'event: reset\ndata: {}\n\nevent: delta\ndata: {"text":"ECI101 ',
            'is "}\n\nevent: delta\ndata: {"text":"9.1."}\n\n',
            `event: done\ndata: ${JSON.stringify(done)}\n\n`,
          ]),
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        ),
      ),
    );
    const seen: string[] = [];
    const result = await aiStudentService.sendMessageStream('c1', { content: 'q' }, (t) => seen.push(t));
    expect(seen).toEqual(['Let me ', '', 'ECI101 is ', 'ECI101 is 9.1.']);
    expect(result).toEqual(done);
    const [url, init] = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toContain('/student/ai/conversations/c1/messages/stream');
    expect(init.headers['X-XSRF-TOKEN']).toBe('t');
  });

  it('turns an error event into an error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(sse(['event: error\ndata: {"message":"Conversation not found"}\n\n']), { status: 200 })),
    );
    await expect(aiStudentService.sendMessageStream('c1', { content: 'q' }, () => undefined)).rejects.toThrow(
      'Conversation not found',
    );
  });
});
