// Integrated Advising Requests workspace inside the Student Book Appointment "Tickets" tab:
// left pane shows the status-filtered ticket grid + detail modal; right rail hosts the New Ticket form.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { PlusCircle, Ticket, User } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import {
  studentPaneClass,
  studentPaneHeaderClass,
  studentPaneScrollClass,
} from '@/shared/components/learning/studentStyles';
import { useMyAdvisingRequests } from '../hooks/queries/useStudentQueries';
import { AdvisingRequestDetailModal } from './AdvisingRequestDetailModal';
import { AdvisingRequestForm } from './AdvisingRequestForm';
import { RequestBoard, RequestBoardError, RequestBoardSkeleton } from './request-board/RequestBoard';
import { groupByColumn } from './request-board/requestBoardModel';

interface BookingTicketPaneProps {
  assignedAdvisorName: string | null;
  initialTicketId?: string | null;
  headerRight?: ReactNode;
}

export function BookingTicketPane({
  assignedAdvisorName,
  initialTicketId,
  headerRight,
}: BookingTicketPaneProps) {
  const { data, isLoading, isError, refetch } = useMyAdvisingRequests();
  const [openId, setOpenId] = useState<string | null>(initialTicketId ?? null);

  useEffect(() => {
    if (initialTicketId) setOpenId(initialTicketId);
  }, [initialTicketId]);

  const grouped = useMemo(() => groupByColumn(data ?? []), [data]);
  const totalCount = data?.length ?? 0;

  return (
    <>
      <section className={cn(studentPaneClass, 'flex min-h-0 flex-1 flex-col overflow-hidden')}>
        <header className={cn(studentPaneHeaderClass, 'flex-wrap gap-2')}>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
              <Ticket className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-sm font-semibold tracking-tight text-ink-primary">Advising Requests</h2>
                <span className="rounded-sm bg-surface-page px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-ink-secondary ring-1 ring-inset ring-line">
                  {totalCount}
                </span>
              </div>
              <p className="truncate text-xs text-ink-muted">
                {assignedAdvisorName
                  ? `Track and follow up on tickets with your advisor · ${assignedAdvisorName}`
                  : 'Track your pending, active, and resolved advising tickets'}
              </p>
            </div>
          </div>
          {headerRight}
        </header>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface-page p-3 lg:overflow-hidden">
          {isLoading ? (
            <RequestBoardSkeleton className="lg:min-h-0 lg:flex-1" />
          ) : isError ? (
            <RequestBoardError onRetry={() => void refetch()} />
          ) : (
            <RequestBoard grouped={grouped} onOpen={setOpenId} className="lg:min-h-0 lg:flex-1" />
          )}
        </div>
      </section>

      <AdvisingRequestDetailModal id={openId} onClose={() => setOpenId(null)} />
    </>
  );
}

export function BookingNewTicketCard({
  assignedAdvisorName,
  assignedAdvisorEmail,
}: {
  assignedAdvisorName: string | null;
  assignedAdvisorEmail: string | null;
}) {
  return (
    <section className={cn(studentPaneClass, 'flex min-h-0 flex-1 flex-col overflow-hidden')}>
      <header className={studentPaneHeaderClass}>
        <div className="flex min-w-0 items-center gap-2">
          <PlusCircle className="size-4 shrink-0 text-brand" aria-hidden />
          <h2 className="truncate text-sm font-semibold tracking-tight text-ink-primary">New Ticket</h2>
        </div>
      </header>

      <div className={cn(studentPaneScrollClass, 'flex flex-col gap-3.5 p-4')}>
        {assignedAdvisorName && (
          <div className="flex items-center gap-2 rounded-md border border-line bg-surface-page px-3 py-2 text-xs">
            <User className="size-3.5 shrink-0 text-brand" aria-hidden />
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink-primary">{assignedAdvisorName}</p>
              {assignedAdvisorEmail && (
                <p className="truncate text-[11px] text-ink-subtle">{assignedAdvisorEmail}</p>
              )}
            </div>
          </div>
        )}

        <AdvisingRequestForm
          disabled={!assignedAdvisorName}
          disabledReason="An academic advisor must be assigned to your profile before you can send a ticket."
        />
      </div>
    </section>
  );
}
