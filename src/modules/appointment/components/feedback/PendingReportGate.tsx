// Blocks the advisor workspace with the report form while any finished session still owes its report.
// The dialog cannot be dismissed; it moves on (or closes) once the refreshed list shows the report filed.

import { useEffect, useState } from 'react';
import { ClipboardText } from '@phosphor-icons/react';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalHeader } from '@/shared/components/ui/ModalParts';
import { formatIsoDay, formatIsoTime } from '@/shared/lib/appointmentDate';
import { useAllAdvisorAppointments } from '../../hooks/queries/useAppointmentQueries';
import { nextReportDue } from '../../utils/reportRequirement';
import { StudentAttendanceHint } from '../chat/StudentAttendanceHint';
import { AdvisorReportRatingForm } from './AdvisorReportRatingForm';
import { MarkAbsentControl } from './MarkAbsentControl';

/** Re-evaluate periodically so a session that ends while the page is open triggers the gate. */
const RECHECK_MS = 30_000;

const NO_DISMISS = () => {};

export function PendingReportGate() {
  const query = useAllAdvisorAppointments();
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), RECHECK_MS);
    return () => window.clearInterval(timer);
  }, []);

  // Reports filed from this gate; hides them at once instead of waiting for the list refetch.
  const [filedIds, setFiledIds] = useState<ReadonlySet<string>>(() => new Set());
  const items = (query.data ?? []).filter((item) => !filedIds.has(item.id));
  // The server flips ACCEPTED to AWAITING_REPORT after the slot ends; refetch only while that flip is pending.
  const awaitingFlip = items.some((item) => item.status === 'ACCEPTED' && new Date(item.endTime).getTime() <= nowMs);
  const { refetch } = query;
  useEffect(() => {
    if (awaitingFlip) void refetch();
  }, [awaitingFlip, nowMs, refetch]);

  const due = nextReportDue(items, nowMs);
  if (!due) return null;
  const markResolved = () => setFiledIds((prev) => new Set(prev).add(due.id));

  return (
    <Modal open onClose={NO_DISMISS} title="Consultation report required" className="w-full max-w-4xl">
      <div className="flex h-[min(760px,90vh)] flex-col overflow-hidden">
        <ModalHeader
          tone="warning"
          icon={<ClipboardText aria-hidden />}
          title={`Report required: ${due.studentName}`}
          description={
            `The session on ${formatIsoDay(due.startTime)} at ${formatIsoTime(due.startTime)} has ended. ` +
            'Submit the consultation report, or record that the student did not attend, to continue.'
          }
        />
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-4 pt-3">
          {due.consultationMode === 'CHAT' ? (
            <StudentAttendanceHint appointmentId={due.id} startTime={due.startTime} />
          ) : (
            <span />
          )}
          {/* A no-show can only be recorded while the session is still open; completed ones need the report. */}
          {due.status === 'AWAITING_REPORT' && <MarkAbsentControl key={due.id} appointmentId={due.id} onMarked={markResolved} />}
        </div>
        <div className="flex min-h-0 flex-1 flex-col p-4">
          <AdvisorReportRatingForm key={due.id} appointmentId={due.id} onSubmitted={markResolved} />
        </div>
      </div>
    </Modal>
  );
}
