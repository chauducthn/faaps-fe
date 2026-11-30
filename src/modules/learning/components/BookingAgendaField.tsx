// Agenda textarea of the booking form, with the "Suggest agenda" shortcut and a character counter.

import { Sparkle as Sparkles } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { studentTextareaClass } from '@/shared/components/learning/studentStyles';

/** A starter agenda built from the student's progress, for the "Suggest agenda" button. */
export function draftAgenda(progress: { currentGpa: number | null; earnedCredits: number } | undefined): string {
  const gpa = progress?.currentGpa != null ? progress.currentGpa.toFixed(2) : 'N/A';
  const summary = progress
    ? `Current GPA: ${gpa}, Credits earned: ${progress.earnedCredits}`
    : 'Reviewing current academic progress';
  return [
    `Academic consultation request (${summary}).`,
    '1. Review upcoming semester course selection & prerequisite sequence.',
    '2. Discuss strategies to stay on track for target GPA and graduation timeline.',
    '3. Clarify elective / OJT / Capstone milestones.',
  ].join('\n');
}

interface BookingAgendaFieldProps {
  value: string;
  maxLength: number;
  missing: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
  onSuggest: () => void;
  rows?: number;
  className?: string;
}

export function BookingAgendaField({
  value,
  maxLength,
  missing,
  onChange,
  onBlur,
  onSuggest,
  rows = 6,
  className,
}: BookingAgendaFieldProps) {
  return (
    <div className={cn('flex min-h-0 flex-1 flex-col gap-1', className)}>
      <div className="flex shrink-0 items-center justify-between">
        <label htmlFor="appointment-reason" className="text-xs font-semibold text-ink-secondary">
          Consultation agenda <span className="text-red-600">*</span>
        </label>
        <button
          type="button"
          onClick={onSuggest}
          className={cn(
            'inline-flex h-6 items-center gap-1 rounded-md bg-brand-soft px-2 text-[11px] font-semibold text-brand-ink',
            'transition-colors hover:bg-brand-soft-strong',
          )}
        >
          <Sparkles className="size-3" aria-hidden />
          Suggest agenda
        </button>
      </div>
      <textarea
        id="appointment-reason"
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        maxLength={maxLength}
        required
        placeholder="Describe the topic you want to discuss with your advisor..."
        className={cn(studentTextareaClass(missing), 'min-h-[4.5rem] flex-1 resize-none')}
      />
      <div className="flex shrink-0 items-center justify-between">
        <p className={cn('text-[11px]', missing ? 'font-semibold text-red-600' : 'text-ink-subtle')}>
          {missing ? 'A reason is required.' : 'The advisor reads this before accepting.'}
        </p>
        <p className="text-[11px] tabular-nums text-ink-subtle">
          {value.length}/{maxLength}
        </p>
      </div>
    </div>
  );
}
