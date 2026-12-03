// Row action for the advisor's assigned-student ticket table: Respond on open tickets, View on closed ones.

import { ChatText, Eye } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { AdvisingRequest } from '../types/advising';

const BUTTON =
  'inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 text-xs font-semibold transition-colors';
const PRIMARY = 'bg-brand text-white hover:bg-brand-hover';
const SECONDARY = 'border border-line bg-white text-ink-secondary hover:bg-surface-hover';

interface RequestRowActionsProps {
  request: AdvisingRequest;
  onOpen: () => void;
}

export function RequestRowActions({ request, onOpen }: RequestRowActionsProps) {
  const isOpen = request.status === 'PENDING' || request.status === 'IN_PROGRESS';
  if (isOpen) {
    return (
      <button type="button" onClick={onOpen} className={cn(BUTTON, PRIMARY)}>
        <ChatText className="size-3.5" aria-hidden />
        Respond
      </button>
    );
  }

  return (
    <button type="button" onClick={onOpen} className={cn(BUTTON, SECONDARY)}>
      <Eye className="size-3.5" aria-hidden />
      View
    </button>
  );
}
