import { Cpu, X } from '@phosphor-icons/react';
import type { AiConfig } from '../../../ai/types/ai-config';
import { StatusBadge } from '../StatusBadge';

/** Header of the configuration dialog: icon tile, title, live status and the close button. */
export function AiConfigHeader({
  title,
  readOnly,
  initial,
  onClose,
}: {
  title: string;
  readOnly: boolean;
  initial?: AiConfig | null;
  onClose: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line-soft bg-white px-6 py-4">
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand ring-1 ring-brand/25">
          <Cpu className="size-[18px]" />
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-semibold text-ink-primary">{title}</h2>
            {initial && (
              <StatusBadge status={initial.isActive ? 'ACTIVE' : 'INACTIVE'} />
            )}
          </div>
          <p className="text-xs text-ink-muted">
            {readOnly
              ? 'Read-only view of this configuration.'
              : 'Configure the model, the limits and the prompt in four short steps.'}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="rounded-lg p-1.5 text-ink-subtle transition-colors hover:bg-line-soft hover:text-ink-secondary"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
