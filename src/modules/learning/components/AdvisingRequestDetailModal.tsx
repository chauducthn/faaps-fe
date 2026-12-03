// Student view of an advising ticket: shows the student's question, the advisor's written comment
// (once answered), and linked 1-on-1 appointment controls (no back-and-forth ticket chat).

import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ChatCircleText } from '@phosphor-icons/react';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { cn } from '@/shared/lib/utils';
import { apiMessage } from '../../../shared/lib/apiMessage';
import { ConfirmDialog } from '../../management/components/ConfirmDialog';
import { RequestStatusBadge } from '../../advising/components/RequestStatusBadge';
import { ticketStatusLine } from '../../advising/utils/ticketStatus';
import { studentBookingLink } from '../../advising/utils/appointmentLink';
import type { AdvisingRequestStatus } from '../../advising/types/advising';
import { studentService } from '../services/studentService';
import { TicketAppointmentLinks } from './ticket-detail/TicketAppointmentLinks';
import { formatDateTime, isClosedStatus } from './ticket-detail/ticketFormat';

const SECTION_LABEL = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle';

export function AdvisingRequestDetailModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const detail = useQuery({
    queryKey: ['student', 'advising-requests', 'detail', id],
    queryFn: () => studentService.getAdvisingRequestDetail(id as string),
    enabled: !!id,
  });
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['student', 'advising-requests'] }),
      queryClient.invalidateQueries({ queryKey: ['student', 'assignment'] }),
    ]);

  const close = () => {
    setConfirmCancel(false);
    onClose();
  };

  const cancel = async () => {
    setCancelling(true);
    try {
      await studentService.cancelAdvisingRequest(id as string);
      toast.success('Request cancelled');
      setConfirmCancel(false);
      await refresh();
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setCancelling(false);
    }
  };

  const data = detail.data;
  const status = (data?.request.status ?? 'PENDING') as AdvisingRequestStatus;
  const closed = isClosedStatus(status);
  const hasLinkedAppointment = Boolean(data?.request.linkedAppointmentId);
  const bookingLink = hasLinkedAppointment || closed ? null : studentBookingLink(data?.request.id ?? null);

  const advisorComment = useMemo(() => {
    if (!data) return null;
    if (data.request.resolutionSummary) return data.request.resolutionSummary;
    const msgs = data.messages.filter((m) => !m.internal && m.senderId !== data.request.studentId);
    return msgs.length > 0 ? msgs[msgs.length - 1].content : null;
  }, [data]);

  return (
    <>
      <Modal open={!!id} onClose={close} title="Advising Request Detail" className="max-w-[640px]">
        <ModalHeader
          icon={<ChatCircleText />}
          tone="brand"
          title={data?.request.title ?? 'Advising Request'}
          description={
            data
              ? `${ticketStatusLine(status, data.request.advisorName)} · Sent ${formatDateTime(data.request.createdAt)}`
              : undefined
          }
          onClose={close}
        >
          {data && (
            <div className="mt-2">
              <RequestStatusBadge status={status} />
            </div>
          )}
        </ModalHeader>

        <ModalBody className="space-y-4">
          {detail.isLoading && <p className="text-sm text-ink-muted">Loading request...</p>}
          {detail.isError && <p className="text-sm text-red-600">Unable to load this request.</p>}
          {data && (
            <>
              <section>
                <p className={SECTION_LABEL}>Your question</p>
                <p className="mt-1 whitespace-pre-wrap break-words rounded-md bg-surface-page p-3 text-sm text-ink-primary">
                  {data.request.description}
                </p>
              </section>

              {advisorComment ? (
                <section>
                  <p className={SECTION_LABEL}>
                    {status === 'REJECTED' ? 'Advisor note' : 'Advisor comment'}
                  </p>
                  <p
                    className={cn(
                      'mt-1 whitespace-pre-wrap break-words rounded-md border p-3 text-sm',
                      status === 'REJECTED'
                        ? 'border-red-200 bg-red-50 text-red-900'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-900',
                    )}
                  >
                    {advisorComment}
                  </p>
                </section>
              ) : !closed ? (
                <InlineAlert tone="info" title="Waiting for advisor comment">
                  <span className="block">
                    Your advisor will respond with a written comment here. If your question needs a live 1-on-1
                    discussion, book an appointment below.
                  </span>
                </InlineAlert>
              ) : null}

              <TicketAppointmentLinks hasLinkedAppointment={hasLinkedAppointment} bookingLink={bookingLink} />
            </>
          )}
        </ModalBody>

        <ModalFooter>
          {data && !closed && (
            <button
              type="button"
              onClick={() => setConfirmCancel(true)}
              className="mr-auto text-xs font-semibold text-red-600 transition-colors hover:text-red-700 hover:underline"
            >
              Cancel request
            </button>
          )}
          <button type="button" onClick={close} className={modalButtonClass('secondary')}>
            Close
          </button>
        </ModalFooter>
      </Modal>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this request?"
        message="The request will be closed and the advisor can no longer respond to it. You can submit a new ticket at any time."
        confirmLabel="Cancel request"
        destructive
        isLoading={cancelling}
        onConfirm={cancel}
        onCancel={() => setConfirmCancel(false)}
      />
    </>
  );
}
