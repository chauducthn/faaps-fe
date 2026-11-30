// Header for DateSelector.

import { CalendarBlank as CalendarDays } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { studentEyebrowClass } from '@/shared/components/learning/studentStyles';

export function DateSelectorHeader() {
  return (
    <p className={cn(studentEyebrowClass, 'flex items-center gap-1.5')}>
      <CalendarDays className="size-3.5" aria-hidden />
      Select a date
    </p>
  );
}
