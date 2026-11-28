import {
  ArrowCounterClockwise as RotateCcw,
  MagnifyingGlassMinus as SearchX,
  Sparkle,
  WarningCircle as CircleAlert,
} from '@phosphor-icons/react';
import { EmptyState } from '../../../../shared/components/common/EmptyState';

export function AiConfigErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <span className="flex size-10 items-center justify-center rounded-md bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/15">
        <CircleAlert className="size-5" weight="fill" />
      </span>
      <div>
        <p className="text-sm font-semibold text-ink-primary">Could not load configurations</p>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
          The list failed to load. Check your connection and try again — your filters are kept.
        </p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-9 items-center gap-1.5 rounded-md bg-ink-primary px-4 text-xs font-semibold text-surface-page transition-colors hover:bg-ink-secondary"
      >
        <RotateCcw className="size-3.5" /> Retry
      </button>
    </div>
  );
}

export function AiConfigEmptyState({
  hasFilters,
}: {
  hasFilters: boolean;
  onClear?: () => void;
  onCreate?: () => void;
}) {
  return (
    <EmptyState
      className="h-full justify-center"
      icon={hasFilters ? <SearchX aria-hidden /> : <Sparkle aria-hidden />}
      title={hasFilters ? 'No configurations match your filters' : 'No configurations yet'}
      description={
        hasFilters
          ? 'Try a different keyword, or clear the provider / purpose filters.'
          : 'Use New configuration to get started.'
      }
    />
  );
}
