// A compact filter dropdown that sits beside a search box: the trigger shows the active option and its count,
// the menu lists every option (empty ones disabled) so it never changes shape.
import { useEffect, useRef, useState } from 'react';
import { CaretDown, Check, FunnelSimple } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { MENU_PANEL_CLASS } from '@/shared/components/ui/MenuParts';

export interface FilterOption<K extends string> {
  key: K;
  label: string;
  count: number;
  disabled?: boolean;
}

interface Props<K extends string> {
  label: string;
  options: FilterOption<K>[];
  value: K;
  onChange: (next: K) => void;
  align?: 'left' | 'right';
  fullWidth?: boolean;
  className?: string;
}

export function FilterDropdown<K extends string>({
  label,
  options,
  value,
  onChange,
  align = 'right',
  fullWidth = false,
  className,
}: Props<K>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const active = options.find((o) => o.key === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative shrink-0', className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${active.label}`}
        className={cn(
          'inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-ink-secondary transition-colors',
          'hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
          fullWidth && 'w-full min-w-0 justify-between',
          open && 'bg-surface-hover text-ink-primary',
        )}
      >
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <FunnelSimple className="size-3.5 shrink-0 text-ink-subtle" aria-hidden />
          <span className="truncate whitespace-nowrap">{active.label}</span>
          <span className="shrink-0 tabular-nums text-ink-subtle">{active.count}</span>
        </span>
        <CaretDown className={cn('size-3 shrink-0 text-ink-subtle transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={label}
          className={cn(
            MENU_PANEL_CLASS,
            'max-h-60 min-w-[11rem] overflow-y-auto',
            align === 'left' && 'left-0 right-auto',
          )}
        >
          {options.map((o) => {
            const selected = o.key === value;
            return (
              <button
                key={o.key}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                disabled={o.disabled}
                onClick={() => {
                  onChange(o.key);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                  'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
                  selected ? 'text-ink-primary' : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary',
                )}
              >
                <Check className={cn('size-3.5 shrink-0 text-brand', !selected && 'invisible')} aria-hidden />
                <span className="flex-1 whitespace-nowrap">{o.label}</span>
                <span className="tabular-nums text-xs text-ink-subtle">{o.count}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
