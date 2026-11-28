// src/modules/advising/components/student360/StudentTranscriptTab.tsx
// The "Transcript" tab of the Student 360 modal: one row per transcript record.

import { StaticTable, type StaticColumn } from '@/shared/components/common/table/StaticTable';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';

interface Props {
  /** The backend may omit the field entirely — the tab must never crash on it. */
  transcript?: TranscriptRow[] | null;
}
export default function StudentTranscriptTab({ transcript }: Props) {
  // A missing payload must not become `transcript.length` on undefined.
  const rows = transcript ?? [];

  const columns: StaticColumn<TranscriptRow>[] = [
    {
      key: 'course',
      header: 'Course',
      render: (row) => (
        <>
          <strong className="text-ink-primary">{row.courseCode}</strong>
          <span className="block text-xs text-ink-muted">{row.courseName}</span>
        </>
      ),
    },
    {
      key: 'semester',
      header: 'Semester',
      render: (row) => <span className="text-ink-secondary">{row.semesterCode}</span>,
    },
    {
      key: 'score',
      header: 'Score',
      align: 'center',
      render: (row) => <span className="font-semibold text-ink-primary">{row.finalScore ?? '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (row) => <span className="text-[13px] text-ink-secondary">{row.status}</span>,
    },
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white">
      <StaticTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        emptyTitle="No transcript records."
        emptyDescription="The student has no imported or recorded results yet."
      />
    </div>
  );
}
