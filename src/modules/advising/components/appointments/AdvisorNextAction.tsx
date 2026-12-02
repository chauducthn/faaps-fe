// The advisor's next step for a Meet / in-person session, shown under the progress rail: review a pending request,
// end a live session, or write the overdue report. Ending and reporting both open the report, which completes it.

import type { ReactNode } from 'react';
import { NotePencil, StopCircle } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { canEndSessionEarly } from '../../../appointment/utils/sessionEnd';

export const primaryButtonClass = 'inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-brand px-3 text-xs font-semibold '
  + 'text-white hover:bg-brand-hover';

interface Action {
  text: string;
  label: string;
  icon: ReactNode;
  onClick: () => void;
}

/** The one thing the advisor should do next for this session, or null when nothing is due. */
export function nextAction(shown: AdvisorAppointment, onOpenModal: () => void, onOpenReport: () => void): Action | null {
  const status = String(shown.status);
  const report = <NotePencil className="size-3.5" aria-hidden />;
  if (status === 'PENDING') return { text: 'Waiting for your decision.', label: 'Review request', icon: report, onClick: onOpenModal };
  if (status === 'AWAITING_REPORT') {
    return { text: 'The session is over. File the report to complete it.', label: 'Write report', icon: report, onClick: onOpenReport };
  }
  if (canEndSessionEarly(shown, Date.now())) {
    return {
      text: 'Session in progress. Ending it asks for the report, which completes the session.',
      label: 'End session',
      icon: <StopCircle className="size-3.5" aria-hidden />,
      onClick: onOpenReport,
    };
  }
  return null;
}

export function NextAction({ action }: { action: Action | null }) {
  if (!action) return null;
  return (
    <div className="space-y-2 rounded-lg border border-brand/30 bg-brand-soft/50 p-3">
      <p className="text-xs font-medium text-ink-primary">{action.text}</p>
      <button type="button" onClick={action.onClick} className={cn(primaryButtonClass, 'w-full')}>
        {action.icon}
        {action.label}
      </button>
    </div>
  );
}
