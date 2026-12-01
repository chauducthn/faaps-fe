import { describe, expect, it } from 'vitest';
import { getChatWindowState } from './chatWindow';

const START = '2026-12-02T10:00:00';
const END = '2026-12-02T10:30:00';
const startMs = new Date(START).getTime();
const endMs = new Date(END).getTime();
const MIN = 60_000;

describe('getChatWindowState', () => {
  it('disables chat when appointment is pending advisor confirmation', () => {
    const state = getChatWindowState({ status: 'PENDING', startTime: START, endTime: END }, startMs);
    expect(state.enabled).toBe(false);
    expect(state.readOnly).toBe(false);
    expect(state.reason).toMatch(/confirmation/i);
  });

  it('disables chat more than 5 minutes before start time', () => {
    const state = getChatWindowState({ status: 'ACCEPTED', startTime: START, endTime: END }, startMs - 6 * MIN);
    expect(state.enabled).toBe(false);
    expect(state.readOnly).toBe(false);
    expect(state.reason).toMatch(/5 minutes before/i);
  });

  it('enables chat exactly 5 minutes before start time', () => {
    const state = getChatWindowState({ status: 'ACCEPTED', startTime: START, endTime: END }, startMs - 5 * MIN);
    expect(state).toEqual({ enabled: true, readOnly: false, reason: null });
  });

  it('keeps chat enabled during the session and up to 15 minutes after end time', () => {
    expect(getChatWindowState({ status: 'ACCEPTED', startTime: START, endTime: END }, startMs + 10 * MIN).enabled).toBe(true);
    expect(getChatWindowState({ status: 'AWAITING_REPORT', startTime: START, endTime: END }, endMs + 15 * MIN).enabled).toBe(true);
  });

  it('disables chat after 15 minutes past end time', () => {
    const state = getChatWindowState({ status: 'AWAITING_REPORT', startTime: START, endTime: END }, endMs + 16 * MIN);
    expect(state.enabled).toBe(false);
    expect(state.readOnly).toBe(false);
    expect(state.reason).toMatch(/15 minutes after/i);
  });

  it('marks closed appointments as read-only', () => {
    for (const status of ['COMPLETED', 'NO_SHOW', 'CANCELLED', 'REJECTED', 'EXPIRED']) {
      const state = getChatWindowState({ status, startTime: START, endTime: END }, startMs);
      expect(state.enabled).toBe(false);
      expect(state.readOnly).toBe(true);
    }
  });
});
