// Student advising requests: tickets go to a shared queue that any advisor can claim, shown as a board.

import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Clock, Plus, X } from '@phosphor-icons/react';
import { AdvisingRequestDetailModal } from '../components/AdvisingRequestDetailModal';
import { AdvisingRequestForm } from '../components/AdvisingRequestForm';
import { RequestBoard, RequestBoardError, RequestBoardSkeleton } from '../components/request-board/RequestBoard';
import { groupByColumn } from '../components/request-board/requestBoardModel';
import { useMyAdvisingRequests } from '../hooks/queries/useStudentQueries';
import { StudentPageHeader } from '@/shared/components/learning/StudentPageHeader';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import {
  studentPaneClass,
  studentPaneScrollClass,
  studentPrimaryButtonClass,
  studentWorkspaceClass,
  studentWorkspaceGridClass,
} from '@/shared/components/learning/studentStyles';
import { cn } from '@/shared/lib/utils';

export default function StudentAdvisingRequests() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useMyAdvisingRequests();
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [queuedNotice, setQueuedNotice] = useState(false);

  const grouped = useMemo(() => groupByColumn(data ?? []), [data]);

  const onSubmitted = async () => {
    setQueuedNotice(true);
    setCreating(false);
    await queryClient.invalidateQueries({ queryKey: ['student', 'advising-requests'] });
  };

  return (
    <div className={studentWorkspaceClass}>
      <StudentPageHeader
        eyebrow="Advising"
        title="Advising Requests"
        description="Send your question to the queue — any available advisor can pick it up and help you."
        actions={
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            aria-expanded={creating}
            aria-controls="advising-request-form"
            className={studentPrimaryButtonClass}
          >
            {creating ? <X className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
            {creating ? 'Close form' : 'Create new request'}
          </button>
        }
      />

      {queuedNotice && (
        <InlineAlert tone="success" role="status" onDismiss={() => setQueuedNotice(false)}>
          <span className="flex items-start gap-2">
            <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Your request has been sent to the queue. An advisor will get back to you as soon as possible.
            </span>
          </span>
        </InlineAlert>
      )}

      {/* The form opens beside the board on wide screens, so the board keeps its place and height. */}
      <div
        className={cn(
          studentWorkspaceGridClass,
          creating
            ? 'lg:grid-rows-[auto_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)] xl:grid-rows-[minmax(0,1fr)]'
            : 'lg:grid-rows-[minmax(0,1fr)]',
        )}
      >
        {creating && (
          <section id="advising-request-form" className={studentPaneClass}>
            <div className={cn(studentPaneScrollClass, 'p-4')}>
              <AdvisingRequestForm onSubmitted={onSubmitted} />
            </div>
          </section>
        )}

        <section aria-label="Advising requests board" className="flex min-h-0 flex-col">
          {isLoading ? (
            <RequestBoardSkeleton className="lg:flex-1" />
          ) : isError ? (
            <RequestBoardError onRetry={() => void refetch()} />
          ) : (
            <RequestBoard grouped={grouped} onOpen={setOpenId} className="lg:min-h-0 lg:flex-1" />
          )}
        </section>
      </div>

      <AdvisingRequestDetailModal id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
