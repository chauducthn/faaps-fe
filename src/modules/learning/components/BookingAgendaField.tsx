// Agenda textarea of the booking form with a character counter.

import { cn } from '@/shared/lib/utils';
import { studentTextareaClass } from '@/shared/components/learning/studentStyles';

interface BookingAgendaFieldProps {
  value: string;
  maxLength: number;
  missing: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
  rows?: number;
  className?: string;
}

export function BookingAgendaField({
  value,
  maxLength,
  missing,
  onChange,
  onBlur,
  rows = 4,
  className,
}: BookingAgendaFieldProps) {
  return (
    <div className={cn('flex min-h-0 flex-1 flex-col gap-1.5', className)}>
      <div className="flex shrink-0 items-center justify-between gap-2">
        <label htmlFor="appointment-reason" className="flex items-baseline gap-1 text-xs font-semibold text-ink-primary">
          <span>Consultation agenda</span>
          <span className="text-red-600">*</span>
        </label>
        <span className="text-[11px] tabular-nums text-ink-subtle">
          {value.length}/{maxLength}
        </span>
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
        className={cn(studentTextareaClass(missing), 'min-h-[3.5rem] flex-1 resize-none rounded-lg bg-surface-page px-3.5 py-2.5 text-sm')}
      />
      {missing && (
        <p className="shrink-0 text-[11px] font-semibold text-red-600">A reason is required.</p>
      )}
    </div>
  );
}
