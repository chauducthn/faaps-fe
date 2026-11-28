import { Fragment } from 'react';
import { ArrowLeft, ArrowRight, Check, SpinnerGap as Loader2 } from '@phosphor-icons/react';
import { ModalFooter, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { cn } from '@/shared/lib/utils';

export const AI_CONFIG_STEPS = [
  { id: 1, label: 'Configuration' },
  { id: 2, label: 'Limits' },
  { id: 3, label: 'System prompt' },
  { id: 4, label: 'Fallback' },
] as const;

/** Horizontal stepper: each step is a numbered disc joined by a rule. */
export function AiConfigStepNav({
  step,
  onJumpStep,
}: {
  step: number;
  onJumpStep: (target: number) => void;
}) {
  return (
    <nav aria-label="Configuration steps" className="border-b border-line-soft bg-white px-6 py-3">
      <ol className="flex items-center gap-2">
        {AI_CONFIG_STEPS.map((item, idx) => {
          const active = step === item.id;
          const completed = step > item.id;
          return (
            <Fragment key={item.id}>
              <li className="flex min-w-0 items-center">
                <button
                  type="button"
                  onClick={() => onJumpStep(item.id)}
                  aria-current={active ? 'step' : undefined}
                  className={cn(
                    'flex min-w-0 items-center gap-2 rounded-md px-2 py-1 text-left transition-colors',
                    active ? 'bg-brand-soft/80' : 'hover:bg-surface-hover',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors',
                      active
                        ? 'bg-brand text-white'
                        : completed
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-line-soft text-ink-muted',
                    )}
                  >
                    {completed ? <Check className="size-3.5" weight="bold" aria-hidden /> : item.id}
                  </span>
                  <span
                    className={cn(
                      'truncate text-xs font-semibold',
                      active ? 'text-brand-ink' : completed ? 'text-ink-primary' : 'text-ink-muted',
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              </li>
              {idx < AI_CONFIG_STEPS.length - 1 && (
                <li aria-hidden className={cn('h-px flex-1', completed ? 'bg-emerald-300' : 'bg-line')} />
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

export function AiConfigStepFooter({
  step,
  isCreate,
  readOnly,
  isLoading,
  canAdvance,
  onBack,
  onClose,
  onNext,
}: {
  step: number;
  isCreate: boolean;
  readOnly: boolean;
  isLoading?: boolean;
  canAdvance: boolean;
  onBack: () => void;
  onClose: () => void;
  onNext: () => void;
}) {
  return (
    <ModalFooter
      start={
        <span className="text-xs font-medium tabular-nums text-ink-muted">
          Step {step} of {AI_CONFIG_STEPS.length}
        </span>
      }
    >
      {step > 1 ? (
        <button type="button" onClick={onBack} className={modalButtonClass('secondary')}>
          <ArrowLeft className="size-3.5" aria-hidden /> Back
        </button>
      ) : (
        <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>
          {readOnly ? 'Close' : 'Cancel'}
        </button>
      )}

      {step < AI_CONFIG_STEPS.length ? (
        <button
          type="button"
          onClick={onNext}
          disabled={!canAdvance}
          className={modalButtonClass('primary', 'min-w-28')}
        >
          Next <ArrowRight className="size-3.5" aria-hidden />
        </button>
      ) : !readOnly ? (
        <button type="submit" disabled={isLoading} className={modalButtonClass('primary', 'min-w-32')}>
          {isLoading && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {isCreate ? 'Create configuration' : 'Save changes'}
        </button>
      ) : (
        <button type="button" onClick={onClose} className={modalButtonClass('primary')}>
          Close
        </button>
      )}
    </ModalFooter>
  );
}
