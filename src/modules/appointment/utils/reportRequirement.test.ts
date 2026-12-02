import { describe, expect, it } from 'vitest';
import type { BookingStatus } from '../types/appointment';
import { needsAdvisorReport, nextReportDue } from './reportRequirement';

const NOW_MS = new Date('2026-12-02T12:00:00').getTime();

type Item = { status: BookingStatus; endTime: string; reportSubmittedAt: string | null };

const item = (overrides: Partial<Item> = {}): Item => ({
  status: 'AWAITING_REPORT',
  endTime: '2026-12-02T11:30:00',
  reportSubmittedAt: null,
  ...overrides,
});

describe('needsAdvisorReport', () => {
  it('requires a report for an ended session without one', () => {
    expect(needsAdvisorReport(item(), NOW_MS)).toBe(true);
    expect(needsAdvisorReport(item({ status: 'COMPLETED' }), NOW_MS)).toBe(true);
  });

  it('is satisfied once the report is filed', () => {
    expect(needsAdvisorReport(item({ reportSubmittedAt: '2026-12-02T11:45:00' }), NOW_MS)).toBe(false);
  });

  it('does not ask before the slot is over or for statuses that never had a session', () => {
    expect(needsAdvisorReport(item({ endTime: '2026-12-02T12:30:00' }), NOW_MS)).toBe(false);
    const neverReportable: readonly BookingStatus[] = ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'EXPIRED', 'NO_SHOW'];
    for (const status of neverReportable) {
      expect(needsAdvisorReport(item({ status }), NOW_MS)).toBe(false);
    }
  });

  it('ignores invalid end times', () => {
    expect(needsAdvisorReport(item({ endTime: 'not-a-date' }), NOW_MS)).toBe(false);
  });
});

describe('nextReportDue', () => {
  it('returns the oldest overdue report first, or null when none is owed', () => {
    const recent = { id: 'recent', ...item({ endTime: '2026-12-02T11:30:00' }) };
    const older = { id: 'older', ...item({ endTime: '2026-12-01T09:30:00' }) };
    const filed = { id: 'filed', ...item({ endTime: '2026-11-30T09:30:00', reportSubmittedAt: '2026-11-30T10:00:00' }) };

    expect(nextReportDue([recent, older, filed], NOW_MS)?.id).toBe('older');
    expect(nextReportDue([filed], NOW_MS)).toBeNull();
    expect(nextReportDue([], NOW_MS)).toBeNull();
  });
});
