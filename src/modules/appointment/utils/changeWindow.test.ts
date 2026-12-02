import { describe, expect, it } from 'vitest';
import { studentChangeLock, studentMayCancel } from './changeWindow';

const START = '2026-12-02T12:00:00';
const at = (iso: string) => new Date(iso).getTime();

describe('studentChangeLock', () => {
  it('allows changes more than 30 minutes before the start', () => {
    expect(studentChangeLock(START, at('2026-12-02T11:29:00'))).toBe('none');
  });

  it('locks from 30 minutes before the start', () => {
    expect(studentChangeLock(START, at('2026-12-02T11:30:00'))).toBe('starting-soon');
    expect(studentChangeLock(START, at('2026-12-02T11:59:59'))).toBe('starting-soon');
  });

  it('locks once the session has started and for an unknown start', () => {
    expect(studentChangeLock(START, at('2026-12-02T12:00:00'))).toBe('in-session');
    expect(studentChangeLock(START, at('2026-12-02T12:20:00'))).toBe('in-session');
    expect(studentChangeLock('not-a-date', at('2026-12-02T09:00:00'))).toBe('in-session');
  });
});

describe('studentMayCancel', () => {
  it('lets the student cancel only while the advisor has not accepted yet', () => {
    expect(studentMayCancel('PENDING')).toBe(true);
    expect(studentMayCancel('ACCEPTED')).toBe(false);
    expect(studentMayCancel('AWAITING_REPORT')).toBe(false);
    expect(studentMayCancel(undefined)).toBe(false);
  });
});
