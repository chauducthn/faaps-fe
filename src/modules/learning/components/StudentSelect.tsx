// Student select with the shared caret: the native arrow is removed and replaced
// by a Phosphor chevron that keeps a comfortable gap from the right edge.

import type { ReactNode, SelectHTMLAttributes } from 'react';
import { CaretDown } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { studentSelectClass } from '@/shared/components/learning/studentStyles';

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  invalid?: boolean;
  children: ReactNode;
};

export function StudentSelect({ invalid = false, className, children, ...rest }: SelectProps) {
  return (
    <div className="relative">
      <select {...rest} className={cn(studentSelectClass(invalid), 'appearance-none pr-9', className)}>
        {children}
      </select>
      <CaretDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
        aria-hidden
      />
    </div>
  );
}
