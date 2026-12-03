// Advisor view of a student ticket: read question, schedule a 1-on-1 appointment for complex cases,
// or leave a single written comment to resolve/reject (no back-and-forth chat conversation).

import { useState } from 'react';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalFooter, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { AdvisorScheduleModal } from '../../appointment/components/AdvisorScheduleModal';
import { useAdvisorTicket } from '../hooks/useAdvisorTicket';
import type { AdvisingRequest } from '../types/advising';
import { TicketHeader } from './ticket-chat/TicketHeader';
import { TicketResponseForm } from './ticket-chat/TicketResponseForm';
import { TicketClosedBar } from './ticket-chat/TicketStateBar';

interface Props {
  request: AdvisingRequest | null;
  onClose: () => void;
}

export function AdvisorRequestDetailModal({ request, onClose }: Props) {
  const ticket = useAdvisorTicket(request);
  const [showSchedule, setShowSchedule] = useState(false);
  const { live } = ticket;
  const status = live?.status ?? 'PENDING';
  const isClosed = status === 'RESOLVED' || status === 'REJECTED' || status === 'CANCELLED';

  return (
    <Modal open={!!request} onClose={onClose} title="Advising Request Detail" className="max-w-[680px]">
      <div className="flex max-h-[88vh] flex-col overflow-hidden">
        <div className="min-h-0 flex-1 overflow-y-auto">
          <TicketHeader
            live={live}
            fallbackComment={ticket.legacyComment}
            onClose={onClose}
            onSchedule={() => setShowSchedule(true)}
          />
        </div>

        {isClosed ? (
          <>
            <TicketClosedBar status={status} />
            <ModalFooter>
              <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>
                Close
              </button>
            </ModalFooter>
          </>
        ) : (
          <TicketResponseForm
            value={ticket.comment.value}
            error={ticket.comment.error}
            busy={ticket.busy}
            onChange={ticket.comment.set}
            onRespond={(kind) => void ticket.respond(kind)}
          />
        )}
      </div>

      <AdvisorScheduleModal
        open={showSchedule}
        studentId={live?.studentId ?? null}
        studentName={live?.studentName ?? null}
        advisingRequestId={live?.id ?? null}
        onClose={() => setShowSchedule(false)}
        onScheduled={() => void ticket.refresh()}
      />
    </Modal>
  );
}
