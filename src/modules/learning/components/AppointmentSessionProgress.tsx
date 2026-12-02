// Vertical stepper of the appointment lifecycle so students always see where they are and what comes next.

import { Check, X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { buildSessionProgress, type ProgressInput, type ProgressStep, type ProgressStepState } from './sessionProgress';

const MARKER_CLASS: Record<ProgressStepState, string> = {
  done: 'bg-brand-soft text-brand ring-brand/25',
  current: 'bg-brand text-white ring-brand/30 shadow-[0_0_0_4px] shadow-brand/15',
  upcoming: 'bg-surface-page text-ink-subtle ring-line',
  failed: 'bg-red-500/10 text-red-500 ring-red-500/30',
};

const STATE_LABEL: Record<ProgressStepState, string> = {
  done: 'completed',
  current: 'in progress',
  upcoming: 'not started',
  failed: 'stopped',
};

function StepMarker({ state, index }: { state: ProgressStepState; index: number }) {
  return (
    <span
      aria-hidden
      className={cn(
        'relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
        'ring-1 ring-inset [&_svg]:size-3',
        MARKER_CLASS[state],
      )}
    >
      {state === 'done' && <Check weight="bold" />}
      {state === 'failed' && <X weight="bold" />}
      {(state === 'current' || state === 'upcoming') && index + 1}
    </span>
  );
}

function StepRow({ step, index, isLast }: { step: ProgressStep; index: number; isLast: boolean }) {
  const muted = step.state === 'upcoming';
  return (
    <li className="relative flex gap-3 pb-3 last:pb-0" aria-current={step.state === 'current' ? 'step' : undefined}>
      {!isLast && (
        <span
          aria-hidden
          className={cn('absolute left-3 top-6 -ml-px h-[calc(100%-1.5rem)] w-0.5', step.state === 'done' ? 'bg-brand/40' : 'bg-line')}
        />
      )}
      <StepMarker state={step.state} index={index} />
      <div className="min-w-0 pt-0.5">
        <p className={cn('text-xs font-semibold', muted ? 'text-ink-muted' : 'text-ink-primary')}>
          {step.label}
          <span className="sr-only"> ({STATE_LABEL[step.state]})</span>
        </p>
        <p
          className={cn(
            'mt-0.5 text-[11px] leading-snug tabular-nums',
            step.state === 'current' ? 'text-brand' : step.state === 'failed' ? 'text-red-500' : 'text-ink-subtle',
          )}
        >
          {step.detail}
        </p>
      </div>
    </li>
  );
}

export function AppointmentSessionProgress({
  item,
  nowMs,
  className,
}: {
  /** Only lifecycle fields are read, so the advisor's appointment shape works too. */
  item: ProgressInput;
  nowMs: number;
  className?: string;
}) {
  const steps = buildSessionProgress(item, nowMs);
  return (
    <section className={cn('space-y-2.5', className)} aria-label="Session progress">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Session progress</p>
      <ol>
        {steps.map((step, index) => (
          <StepRow key={step.key} step={step} index={index} isLast={index === steps.length - 1} />
        ))}
      </ol>
    </section>
  );
}
