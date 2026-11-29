// The course header's result tag: the latest attempt only (term, mark). Clicking it lists every attempt of the
// course, oldest first: when it was taken, the mark, and whether it was passed or failed.

import { useEffect, useRef, useState } from 'react';
import { CaretDown } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { MENU_PANEL_CLASS } from '@/shared/components/ui/MenuParts';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import { classifyStatus } from './curriculumCourseHelpers';

const TONE = {
  PASSED: { dot: 'bg-emerald-500', pill: 'border-emerald-200/80 bg-emerald-50/70 text-emerald-700', label: 'Passed', text: 'text-emerald-700' },
  FAILED: { dot: 'bg-red-500', pill: 'border-red-200/80 bg-red-50/70 text-red-700', label: 'Failed', text: 'text-red-700' },
  IN_PROGRESS: { dot: 'bg-brand', pill: 'border-brand/20 bg-brand-soft text-brand-ink', label: 'Studying', text: 'text-brand-ink' },
  NOT_TAKEN: { dot: 'bg-ink-subtle', pill: 'border-line bg-surface-page text-ink-secondary', label: 'Not taken', text: 'text-ink-muted' },
} as const;

const markLabel = (a: TranscriptRow) => {
  if (a.finalScore != null) return a.finalScore.toFixed(1);
  const kind = classifyStatus(a);
  return kind === 'PASSED' ? 'Pass' : kind === 'FAILED' ? 'Fail' : '—';
};

export function AttemptHistoryTag({ attempts, courseCode }: { attempts: TranscriptRow[]; courseCode: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const sorted = [...attempts].sort((a, b) => a.attemptNumber - b.attemptNumber);
  const latest = sorted[sorted.length - 1];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!latest) return null;
  const tone = TONE[classifyStatus(latest)];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${courseCode} attempt history: latest ${latest.semesterCode || latest.semesterName}, ${tone.label} ${markLabel(latest)}`}
        className={cn(
          'inline-flex h-6 items-center gap-1.5 rounded-sm border px-1.5 font-mono text-[11px] font-semibold transition-colors hover:brightness-110',
          tone.pill,
        )}
      >
        <span className={cn('size-1.5 rounded-full', tone.dot)} />
        <span>{latest.semesterCode || latest.semesterName}</span>
        <span className="opacity-50">·</span>
        <span>{markLabel(latest)}</span>
        {sorted.length > 1 && <span className="opacity-70">({sorted.length} tries)</span>}
        <CaretDown className={cn('size-3 opacity-70 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <div role="dialog" aria-label={`${courseCode} attempt history`} className={cn(MENU_PANEL_CLASS, 'min-w-[16rem] p-0')}>
          <p className="border-b border-line-soft px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
            Attempt history
          </p>
          <ol className="divide-y divide-line-soft">
            {sorted.map((a) => {
              const t = TONE[classifyStatus(a)];
              const viaOther = a.courseCode.trim().toUpperCase() !== courseCode.trim().toUpperCase();
              return (
                <li key={`${a.id}-${a.attemptNumber}`} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 px-3 py-2">
                  <span className={cn('size-2 rounded-full', t.dot)} aria-hidden />
                  <span className="min-w-0">
                    <span className="block font-mono text-[12px] font-semibold text-ink-primary">
                      {a.semesterCode || a.semesterName}
                    </span>
                    <span className="block truncate text-[11px] text-ink-muted">
                      Attempt {a.attemptNumber}
                      {viaOther && ` · as ${a.courseCode}`}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-mono text-[12px] font-semibold tabular-nums text-ink-primary">{markLabel(a)}</span>
                    <span className={cn('block text-[11px] font-medium', t.text)}>
                      {t.label}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
