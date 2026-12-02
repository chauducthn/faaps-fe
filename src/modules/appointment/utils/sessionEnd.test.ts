import { describe, expect, it } from 'vitest';
import { canEndSessionEarly } from './sessionEnd';

const START = '2026-12-02T15:30:00';
const at = (iso: string) => new Date(iso).getTime();

describe('canEndSessionEarly', () => {
  it('opens a chat session for ending when the chat opens, 5 minutes early', () => {
    const chat = { status: 'ACCEPTED', startTime: START, consultationMode: 'CHAT' };
    expect(canEndSessionEarly(chat, at('2026-12-02T15:24:59'))).toBe(false);
    expect(canEndSessionEarly(chat, at('2026-12-02T15:25:00'))).toBe(true);
  });

  it('opens Meet and in-person sessions only once the slot starts', () => {
    for (const mode of ['MEET', 'OFFLINE']) {
      const session = { status: 'ACCEPTED', startTime: START, consultationMode: mode };
      expect(canEndSessionEarly(session, at('2026-12-02T15:29:59'))).toBe(false);
      expect(canEndSessionEarly(session, at('2026-12-02T15:30:00'))).toBe(true);
    }
  });

  it('never applies to sessions that are not accepted or have no valid start', () => {
    const now = at('2026-12-02T15:45:00');
    expect(canEndSessionEarly({ status: 'PENDING', startTime: START, consultationMode: 'MEET' }, now)).toBe(false);
    expect(canEndSessionEarly({ status: 'AWAITING_REPORT', startTime: START, consultationMode: 'MEET' }, now)).toBe(false);
    expect(canEndSessionEarly({ status: 'ACCEPTED', startTime: 'bad', consultationMode: 'MEET' }, now)).toBe(false);
  });
});
