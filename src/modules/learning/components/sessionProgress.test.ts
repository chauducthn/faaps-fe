import { describe, expect, it } from 'vitest';
import { buildSessionProgress, type ProgressStepState } from './sessionProgress';

const NOW_MS = new Date('2026-12-02T11:30:00').getTime();

type Item = Parameters<typeof buildSessionProgress>[0];

const base: Item = {
  status: 'PENDING',
  startTime: '2026-12-02T12:00:00',
  endTime: '2026-12-02T12:30:00',
  createdAt: '2026-12-02T11:29:00',
  confirmedAt: null,
  consultationMode: 'CHAT',
};

const states = (item: Item, nowMs = NOW_MS): ProgressStepState[] =>
  buildSessionProgress(item, nowMs).map((step) => step.state);

describe('buildSessionProgress', () => {
  it('marks advisor confirmation as current while pending', () => {
    const steps = buildSessionProgress(base, NOW_MS);
    expect(steps.map((s) => s.key)).toEqual(['booked', 'confirm', 'open', 'session', 'report']);
    expect(states(base)).toEqual(['done', 'current', 'upcoming', 'upcoming', 'upcoming']);
    expect(steps[0].detail).toContain('11:29');
  });

  it('shows the chat unlock time 5 minutes before start for chat sessions', () => {
    const open = buildSessionProgress(base, NOW_MS)[2];
    expect(open.label).toBe('Chat opens');
    expect(open.detail).toContain('11:55');
  });

  it('uses the start time and a generic label for non-chat sessions', () => {
    const open = buildSessionProgress({ ...base, consultationMode: 'MEET' }, NOW_MS)[2];
    expect(open.label).toBe('Session access opens');
    expect(open.detail).toContain('12:00');
  });

  it('focuses on access opening once accepted and before start', () => {
    const accepted: Item = { ...base, status: 'ACCEPTED', confirmedAt: '2026-12-02T11:40:00' };
    const steps = buildSessionProgress(accepted, NOW_MS);
    expect(steps.map((s) => s.state)).toEqual(['done', 'done', 'current', 'upcoming', 'upcoming']);
    expect(steps[1].detail).toContain('Confirmed');
  });

  it('marks the consultation as current during the session window', () => {
    const accepted: Item = { ...base, status: 'ACCEPTED' };
    const during = new Date('2026-12-02T12:10:00').getTime();
    expect(states(accepted, during)).toEqual(['done', 'done', 'done', 'current', 'upcoming']);
    expect(buildSessionProgress(accepted, during)[1].detail).toBe('Accepted');
  });

  it('marks the report as current while awaiting report and done when completed', () => {
    expect(states({ ...base, status: 'AWAITING_REPORT' })).toEqual(['done', 'done', 'done', 'done', 'current']);
    expect(states({ ...base, status: 'COMPLETED' })).toEqual(['done', 'done', 'done', 'done', 'done']);
  });

  it.each([
    ['REJECTED', 'Declined by advisor'],
    ['EXPIRED', 'Request expired before confirmation'],
    ['CANCELLED', 'Appointment was cancelled'],
  ] as const)('fails confirmation and leaves later steps upcoming when %s before confirmation', (status, detail) => {
    const steps = buildSessionProgress({ ...base, status }, NOW_MS);
    expect(steps.map((s) => s.state)).toEqual(['done', 'failed', 'upcoming', 'upcoming', 'upcoming']);
    expect(steps[1].detail).toBe(detail);
  });

  it('keeps confirmation done but fails timed steps when cancelled after confirmation', () => {
    const cancelled: Item = { ...base, status: 'CANCELLED', confirmedAt: '2026-12-02T11:40:00' };
    expect(states(cancelled)).toEqual(['done', 'done', 'failed', 'failed', 'upcoming']);
  });

  it('fails the consultation step on no-show', () => {
    const steps = buildSessionProgress({ ...base, status: 'NO_SHOW' }, NOW_MS);
    expect(steps[3]).toMatchObject({ state: 'failed', detail: 'Marked as no-show' });
  });

  it('falls back gracefully when timestamps are missing or invalid', () => {
    const steps = buildSessionProgress({ ...base, createdAt: '', startTime: 'bad' }, NOW_MS);
    expect(steps[0].detail).toBe('Request sent');
    expect(steps[2].detail).toBe('—');
  });
});
