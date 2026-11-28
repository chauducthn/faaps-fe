import { useState, type ChangeEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { Minus, Plus } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';

export const aiFieldClass = cn(
  'h-9 w-full rounded-md border border-line bg-white px-3 text-[13px] text-ink-primary',
  'placeholder:text-ink-subtle shadow-2xs transition-colors',
  'hover:border-ink-subtle/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15',
  'disabled:cursor-not-allowed disabled:bg-surface-page disabled:opacity-60',
);

export const aiTextareaClass = cn(
  'w-full rounded-md border border-line bg-white px-3 py-2.5 text-[13px] text-ink-primary',
  'placeholder:text-ink-subtle shadow-2xs transition-colors',
  'hover:border-ink-subtle/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15',
  'disabled:cursor-not-allowed disabled:bg-surface-page disabled:opacity-60',
);

export const aiLabelClass = 'mb-1.5 block text-[13px] font-medium text-ink-secondary';
export const aiSelectClass = cn(aiFieldClass, 'appearance-none pr-9');
export const aiNoSpinClass = cn(
  aiFieldClass,
  'font-mono font-semibold tabular-nums [appearance:textfield]',
  '[&::-webkit-inner-spin-button]:appearance-none',
  '[&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none',
);

const STEP_BUTTON_CLASS = cn(
  'flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-white text-ink-muted',
  'transition-colors hover:border-brand hover:text-brand-ink disabled:cursor-not-allowed disabled:opacity-50',
);

/** A card that frames one configuration group: badge + title + hint, then the fields. */
export function AiFormSection({
  step,
  title,
  hint,
  fill = false,
  children,
}: {
  step?: number;
  title: string;
  hint: string;
  /** Stretch the card to the height of the dialog body so a textarea can fill it. */
  fill?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-lg border border-line bg-white shadow-2xs',
        fill && 'flex h-full min-h-0 flex-col',
      )}
    >
      <div className="flex shrink-0 items-center gap-2.5 border-b border-line-soft px-4 py-3">
        {step !== undefined && (
          <span
            className={cn(
              'flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-soft',
              'text-[11px] font-semibold text-brand-ink ring-1 ring-brand/25',
            )}
          >
            {step}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-[13px] font-semibold text-ink-primary">{title}</h3>
          <p className="text-[11px] text-ink-subtle">{hint}</p>
        </div>
      </div>
      <div className={cn('p-4', fill ? 'flex min-h-0 flex-1 flex-col gap-4' : 'space-y-4')}>
        {children}
      </div>
    </section>
  );
}

export function AiStepperField({
  label,
  hint,
  error,
  disabled,
  className,
  inputProps,
  onStep,
}: {
  label: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
  inputProps: InputHTMLAttributes<HTMLInputElement>;
  onStep: (dir: 1 | -1) => void;
}) {
  const [touched, setTouched] = useState(false);

  return (
    <div className={className}>
      <label className={aiLabelClass}>{label}</label>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={disabled}
          onClick={() => {
            setTouched(true);
            onStep(-1);
          }}
          className={STEP_BUTTON_CLASS}
        >
          <Minus className="size-3.5" />
        </button>
        <input
          type="number"
          inputMode="numeric"
          disabled={disabled}
          {...inputProps}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            setTouched(true);
            inputProps.onChange?.(e);
          }}
          onFocus={() => setTouched(true)}
          className={cn(aiNoSpinClass, 'text-center')}
        />
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={disabled}
          onClick={() => {
            setTouched(true);
            onStep(1);
          }}
          className={STEP_BUTTON_CLASS}
        >
          <Plus className="size-3.5" />
        </button>
      </div>
      {hint && touched && !error && <p className="mt-1 text-[11px] text-ink-subtle">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

export function AiFormField({
  label,
  required,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  const [touched, setTouched] = useState(false);

  return (
    <div
      className={cn('min-w-0', className)}
      onFocusCapture={() => setTouched(true)}
      onBlurCapture={() => setTouched(true)}
    >
      <label className={aiLabelClass}>
        {label}
        {required && <span className="ml-0.5 text-brand">*</span>}
      </label>
      {children}
      {hint && touched && !error && <p className="mt-1 text-[11px] text-ink-subtle">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
