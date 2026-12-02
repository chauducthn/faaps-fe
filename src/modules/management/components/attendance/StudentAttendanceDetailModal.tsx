import { Student } from '@phosphor-icons/react';
import { StaticTable, type StaticColumn } from '@/shared/components/common/table/StaticTable';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { useStudentAttendanceRecords } from '../../hooks/queries/useAttendance';
import type { AttendanceRecordItem } from '../../types/attendance';
import { renderAbsentRate, renderResultBadge } from './attendanceRecordColumns';

export interface SelectedStudentSummary {
  studentId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  majorCode: string | null;
  cohortVersion: string | null;
}

const detailColumns: StaticColumn<AttendanceRecordItem>[] = [
  {
    key: 'course',
    header: 'Course',
    render: (row) => (
      <div className="min-w-0">
        <span className="font-mono text-xs font-semibold text-ink-secondary">{row.courseCode}</span>
        {row.courseName && <span className="block text-xs text-ink-muted">{row.courseName}</span>}
      </div>
    ),
  },
  {
    key: 'semester',
    header: 'Semester',
    align: 'center',
    cellClassName: 'whitespace-nowrap',
    render: (row) => <span className="font-mono text-xs text-ink-secondary">{row.semesterCode}</span>,
  },
  {
    key: 'sessions',
    header: 'Absent / Total',
    align: 'center',
    cellClassName: 'whitespace-nowrap',
    render: (row) => (
      <span className="font-medium tabular-nums text-ink-primary">
        {row.absentSessions} / {row.totalSessions}
      </span>
    ),
  },
  { key: 'rate', header: 'Absent rate', align: 'center', cellClassName: 'whitespace-nowrap', render: renderAbsentRate },
  {
    key: 'result',
    header: 'Status',
    align: 'center',
    cellClassName: 'whitespace-nowrap',
    render: (row) => renderResultBadge(row.result),
  },
];

interface Props {
  student: SelectedStudentSummary | null;
  onClose: () => void;
}

/** Displays every recorded course attendance entry for a single student. */
export function StudentAttendanceDetailModal({ student, onClose }: Props) {
  const query = useStudentAttendanceRecords(student?.studentId ?? null);
  const rows = query.data ?? [];
  const fails = rows.filter((r) => r.result === 'FAIL').length;
  const warnings = rows.filter((r) => r.result === 'WARNING').length;
  const passes = rows.filter((r) => r.result === 'OK').length;

  const metaParts = [
    student?.studentCode,
    student?.majorCode && student?.cohortVersion ? `${student.majorCode} · ${student.cohortVersion}` : student?.majorCode,
    student?.studentEmail,
  ].filter(Boolean);

  return (
    <Modal
      open={!!student}
      onClose={onClose}
      title={student ? `Attendance detail for ${student.studentCode}` : 'Student attendance detail'}
      className="max-w-[820px]"
    >
      <ModalHeader
        icon={<Student aria-hidden />}
        tone={fails > 0 ? 'danger' : warnings > 0 ? 'warning' : 'brand'}
        title={student ? `${student.studentName} (${student.studentCode})` : ''}
        description={metaParts.join(' · ')}
        onClose={onClose}
      >
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="rounded-sm bg-line-soft px-2 py-0.5 text-xs font-medium tabular-nums text-ink-secondary">
            Courses: {rows.length}
          </span>
          <span className="rounded-sm bg-emerald-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-emerald-700">
            Pass: {passes}
          </span>
          <span className="rounded-sm bg-amber-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-amber-700">
            Warning: {warnings}
          </span>
          <span className="rounded-sm bg-red-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-red-600">
            Fail: {fails}
          </span>
        </div>
      </ModalHeader>

      <ModalBody className="p-0">
        <StaticTable
          stickyHeader
          columns={detailColumns}
          rows={rows}
          rowKey={(row) => row.id}
          loading={query.isLoading}
          error={query.isError ? 'Could not load student attendance records.' : undefined}
          onRetry={() => query.refetch()}
          emptyTitle="No attendance records for this student"
          minWidth="600px"
        />
      </ModalBody>

      <ModalFooter>
        <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>
          Close
        </button>
      </ModalFooter>
    </Modal>
  );
}
