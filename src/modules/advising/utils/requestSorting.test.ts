import { describe, expect, it } from 'vitest';
import type { AdvisorAppointment } from '../../appointment/types/appointment';
import type { AdvisingRequest } from '../types/advising';
import {
  sortAdvisingRequests,
  sortAdvisorAppointments,
  sortDayGroups,
} from './requestSorting';

const NOW = new Date('2026-12-02T10:00:00');
const NOW_MS = NOW.getTime();

const makeAppt = (id: string, status: AdvisorAppointment['status'], start: string, end: string): AdvisorAppointment => ({
  id,
  studentId: `stu-${id}`,
  studentName: `Student ${id}`,
  studentCode: `SE${id}`,
  startTime: start,
  endTime: end,
  reason: 'Agenda',
  status,
  decisionNote: null,
  consultationSummary: null,
  createdAt: '2026-12-01T08:00:00',
  consultationMode: 'CHAT',
});

describe('sortAdvisorAppointments', () => {
  const fixtures = [
    makeAppt('cancelled-early', 'CANCELLED', '2026-12-02T08:00:00', '2026-12-02T08:30:00'),
    makeAppt('completed-early', 'COMPLETED', '2026-12-02T08:30:00', '2026-12-02T09:00:00'),
    makeAppt('awaiting-late', 'AWAITING_REPORT', '2026-12-02T09:00:00', '2026-12-02T09:30:00'),
    makeAppt('accepted-later', 'ACCEPTED', '2026-12-02T14:00:00', '2026-12-02T14:30:00'),
    makeAppt('pending-soon', 'PENDING', '2026-12-02T11:00:00', '2026-12-02T11:30:00'),
    makeAppt('live-now', 'ACCEPTED', '2026-12-02T10:10:00', '2026-12-02T10:40:00'),
    makeAppt('no-show', 'NO_SHOW', '2026-12-02T09:00:00', '2026-12-02T09:30:00'),
  ];

  it('orders actionable appointments first in smart mode', () => {
    const ordered = sortAdvisorAppointments(fixtures, 'smart', NOW_MS).map((a) => a.id);
    expect(ordered).toEqual([
      'live-now',
      'pending-soon',
      'awaiting-late',
      'accepted-later',
      'completed-early',
      'no-show',
      'cancelled-early',
    ]);
  });

  it('orders purely by startTime ascending in time mode', () => {
    const ordered = sortAdvisorAppointments(fixtures, 'time', NOW_MS).map((a) => a.id);
    expect(ordered[0]).toBe('cancelled-early');
    expect(ordered[ordered.length - 1]).toBe('accepted-later');
  });
});

describe('sortDayGroups', () => {
  const days = [
    { key: '2026-12-01' },
    { key: '2026-12-04' },
    { key: '2026-12-02' },
    { key: '2026-11-30' },
    { key: '2026-12-03' },
  ];

  it('places today first, then upcoming ascending, then past descending in smart mode', () => {
    expect(sortDayGroups(days, 'smart', NOW).map((d) => d.key)).toEqual([
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-01',
      '2026-11-30',
    ]);
  });

  it('orders chronologically in time mode', () => {
    expect(sortDayGroups(days, 'time', NOW).map((d) => d.key)).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ]);
  });
});

describe('sortAdvisingRequests', () => {
  const base = (id: string, overrides: Partial<AdvisingRequest>): AdvisingRequest => ({
    id,
    studentId: `s-${id}`,
    studentName: `Student ${id}`,
    studentCode: `SE${id}`,
    advisorId: null,
    advisorName: null,
    studyPlanId: null,
    requestType: 'ACADEMIC_GUIDANCE',
    title: `Ticket ${id}`,
    description: null,
    status: 'PENDING',
    resolvedAt: null,
    resolutionSummary: null,
    createdAt: '2026-12-01T10:00:00',
    updatedAt: '2026-12-01T10:00:00',
    ...overrides,
  });

  it('sorts PENDING by sameMajorGroup first then oldest createdAt (FIFO)', () => {
    const list = [
      base('other-old', { sameMajorGroup: false, createdAt: '2026-12-01T08:00:00' }),
      base('same-new', { sameMajorGroup: true, createdAt: '2026-12-02T09:00:00' }),
      base('same-old', { sameMajorGroup: true, createdAt: '2026-12-01T09:00:00' }),
    ];
    expect(sortAdvisingRequests(list, 'PENDING').map((r) => r.id)).toEqual([
      'same-old',
      'same-new',
      'other-old',
    ]);
  });

  it('sorts IN_PROGRESS by participatedByMe first then oldest updatedAt', () => {
    const list = [
      base('other', { status: 'IN_PROGRESS', participatedByMe: false, updatedAt: '2026-12-01T08:00:00' }),
      base('mine-new', { status: 'IN_PROGRESS', participatedByMe: true, updatedAt: '2026-12-02T09:00:00' }),
      base('mine-old', { status: 'IN_PROGRESS', participatedByMe: true, updatedAt: '2026-12-01T09:00:00' }),
    ];
    expect(sortAdvisingRequests(list, 'IN_PROGRESS').map((r) => r.id)).toEqual([
      'mine-old',
      'mine-new',
      'other',
    ]);
  });

  it('sorts RESOLVED by newest resolvedAt descending', () => {
    const list = [
      base('older', { status: 'RESOLVED', resolvedAt: '2026-12-01T10:00:00' }),
      base('newer', { status: 'RESOLVED', resolvedAt: '2026-12-02T10:00:00' }),
    ];
    expect(sortAdvisingRequests(list, 'RESOLVED').map((r) => r.id)).toEqual(['newer', 'older']);
  });
});
