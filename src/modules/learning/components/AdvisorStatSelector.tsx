// Interactive Advisor stat card for BookingSummaryHeader that opens the AdvisorPicker in a modal.

import { useState } from 'react';
import { CaretDown, User as UserRound } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { AdvisorPicker } from '../../appointment/components/AdvisorPicker';
import type { AdvisorOption } from '../../appointment/types/advisorOption';

interface AdvisorStatSelectorProps {
  advisorName: string | null;
  advisorMeta?: string | null;
  advisors: AdvisorOption[];
  value: string | null;
  onChange: (advisorId: string) => void;
  slotCounts?: Record<string, number>;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  listUnavailable?: boolean;
}

export function AdvisorStatSelector({
  advisorName,
  advisorMeta,
  advisors,
  value,
  onChange,
  slotCounts,
  isLoading,
  isError,
  onRetry,
  listUnavailable = false,
}: AdvisorStatSelectorProps) {
  const [open, setOpen] = useState(false);

  const content = (
    <>
      <span className="shrink-0 text-brand [&_svg]:size-4">
        <UserRound aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex h-4 items-center justify-between gap-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] leading-none text-ink-subtle">
            Advisor
          </p>
          {advisorMeta && (
            <span
              title={advisorMeta}
              className="max-w-[100px] truncate rounded-sm bg-brand-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-brand-ink ring-1 ring-inset ring-brand/20"
            >
              {advisorMeta}
            </span>
          )}
        </div>
        <p className="mt-1 truncate text-[13px] font-semibold leading-tight text-ink-primary">
          {advisorName ?? 'Assigned advisor'}
        </p>
      </div>
      {!listUnavailable && (
        <CaretDown className="size-3.5 shrink-0 text-ink-subtle transition-colors group-hover:text-brand" aria-hidden />
      )}
    </>
  );

  if (listUnavailable) {
    return (
      <div
        title="Choosing a specific advisor is unavailable right now — your request goes to your assigned advisor."
        className="flex h-full min-w-0 items-center gap-3 rounded-lg border border-line bg-surface-page px-3.5 py-2.5"
      >
        {content}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Click to choose an advisor"
        className={cn(
          'group flex h-full w-full min-w-0 items-center gap-3 rounded-lg border border-line bg-surface-page px-3.5 py-2.5 text-left transition-colors',
          'hover:border-brand/50 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30',
        )}
      >
        {content}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Choose an advisor"
        className="w-full max-w-lg"
      >
        <ModalHeader
          icon={<UserRound aria-hidden />}
          title="Choose an advisor"
          description="Advisors in your major group with available slots appear first."
          onClose={() => setOpen(false)}
        />
        <AdvisorPicker
          embedded
          className="max-h-[56vh] min-h-[320px]"
          advisors={advisors}
          value={value}
          onChange={(next) => {
            onChange(next);
            setOpen(false);
          }}
          slotCounts={slotCounts}
          isLoading={isLoading}
          isError={isError}
          onRetry={onRetry}
        />
        <ModalFooter
          start={
            !isLoading && advisors.length > 0 ? (
              <span className="text-xs font-medium tabular-nums text-ink-muted">
                {advisors.length} {advisors.length === 1 ? 'advisor' : 'advisors'} available
              </span>
            ) : undefined
          }
        >
          <button type="button" onClick={() => setOpen(false)} className={modalButtonClass('secondary')}>
            Close
          </button>
        </ModalFooter>
      </Modal>
    </>
  );
}
