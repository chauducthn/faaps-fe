// Clamped note (agenda, advisor note, summary) for the narrow appointment column, with a full-text dialog.

import { useLayoutEffect, useRef, useState } from 'react';
import { NotePencil } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalHeader } from '@/shared/components/ui/ModalParts';

/**
 * Notes (agenda, advisor note, summary) take at most two lines, however long they are, so a pasted log or URL
 * never makes the side column grow a scrollbar. The full text opens in a dialog instead of expanding in place.
 */
export function NoteBlock({
  label,
  content,
  tone = 'neutral',
  description,
}: {
  label: string;
  content: string;
  tone?: 'neutral' | 'brand';
  /** One line under the dialog title saying where the note comes from. */
  description?: string;
}) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [overflows, setOverflows] = useState(false);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (el) setOverflows(el.scrollHeight > el.clientHeight + 1);
  }, [content]);

  return (
    <section className="space-y-1">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">{label}</p>
      <div
        className={cn(
          'rounded-lg border px-2.5 py-2',
          tone === 'brand' ? 'border-brand/25 bg-brand-soft/50' : 'border-line bg-surface-page',
        )}
      >
        <p
          ref={textRef}
          className="line-clamp-2 whitespace-pre-wrap text-xs leading-relaxed text-ink-primary [overflow-wrap:anywhere]"
        >
          {content}
        </p>
        {overflows && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-1 text-[11px] font-semibold text-brand hover:underline"
          >
            View full {label.toLowerCase()}
          </button>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={label} className="w-full max-w-lg">
        <ModalHeader
          icon={<NotePencil aria-hidden />}
          title={label}
          description={description}
          divided={false}
          onClose={() => setOpen(false)}
        />
        <div className="px-5 pb-5">
          <p
            className={cn(
              'max-h-[60vh] overflow-y-auto whitespace-pre-wrap rounded-lg border px-4 py-3 text-sm leading-relaxed',
              'text-ink-primary [overflow-wrap:anywhere]',
              tone === 'brand' ? 'border-brand/25 bg-brand-soft/50' : 'border-line bg-surface-page',
            )}
          >
            {content}
          </p>
        </div>
      </Modal>
    </section>
  );
}
