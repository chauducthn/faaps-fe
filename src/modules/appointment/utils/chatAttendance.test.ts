import { describe, expect, it } from 'vitest';
import { studentAttendance } from './chatAttendance';

const START = '2026-12-02T12:00:00';
const msg = (senderRole: 'STUDENT' | 'ADVISOR' | 'AI', createdAt: string) => ({ senderRole, createdAt });

describe('studentAttendance', () => {
  it('reports absence when the student never wrote, regardless of advisor or AI messages', () => {
    expect(studentAttendance([], START)).toEqual({ joined: false, lateMinutes: 0 });
    expect(studentAttendance([msg('ADVISOR', '2026-12-02T12:01:00'), msg('AI', '2026-12-02T12:02:00')], START))
      .toEqual({ joined: false, lateMinutes: 0 });
  });

  it('measures lateness from the earliest student message, in whole minutes', () => {
    const messages = [
      msg('STUDENT', '2026-12-02T12:20:30'),
      msg('ADVISOR', '2026-12-02T12:00:10'),
      msg('STUDENT', '2026-12-02T12:12:59'),
    ];
    expect(studentAttendance(messages, START)).toEqual({ joined: true, lateMinutes: 12 });
  });

  it('treats early or on-time arrival as zero minutes late', () => {
    expect(studentAttendance([msg('STUDENT', '2026-12-02T11:57:00')], START)).toEqual({ joined: true, lateMinutes: 0 });
    expect(studentAttendance([msg('STUDENT', '2026-12-02T12:00:40')], START)).toEqual({ joined: true, lateMinutes: 0 });
  });

  it('ignores unparsable timestamps and tolerates an invalid start', () => {
    expect(studentAttendance([msg('STUDENT', 'garbage')], START)).toEqual({ joined: false, lateMinutes: 0 });
    expect(studentAttendance([msg('STUDENT', '2026-12-02T12:30:00')], 'bad')).toEqual({ joined: true, lateMinutes: 0 });
  });
});
