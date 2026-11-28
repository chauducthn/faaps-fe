// src/modules/learning/components/study-plan/CourseCard.tsx
// One draggable course card of the student's study-plan board.
// The card carries the course code, credits, prerequisites and a keyboard-friendly
// semester picker (the select is the accessible alternative to drag & drop).

import { useState } from 'react';
import { ShieldWarning as ShieldAlert } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { BOARD_POOL } from '../../services/studentStudyPlanService';
import type { ViewItem } from './types';

interface Props {
  course: ViewItem;
  /** How many semester columns the board shows; the move menu lists them all. */
  columnCount: number;
  onMove: (courseId: string, semesterNumber: number) => void;
}

export default function CourseCard({ course, columnCount, onMove }: Props) {
  const [dragging, setDragging] = useState(false);
  const targets = [BOARD_POOL, ...Array.from({ length: columnCount }, (_, i) => i + 1)];

  return (
    <article
      data-testid="plan-course"
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', course.courseId);
        const ghost = document.createElement('div');
        ghost.textContent = `${course.code} · ${course.credits}cr`;
        ghost.style.cssText =
          'position:fixed;top:-1000px;left:0;padding:8px 14px;border-radius:8px;' +
          'background:var(--brand);color:var(--surface-page);font:600 12px Inter,sans-serif;' +
          'box-shadow:0 8px 24px rgba(0,0,0,.18);white-space:nowrap;';
        document.body.appendChild(ghost);
        event.dataTransfer.setDragImage(ghost, 60, 18);
        setTimeout(() => ghost.remove(), 0);
        setDragging(true);
      }}
      onDragEnd={() => setDragging(false)}
      className={cn(
        'group relative cursor-grab rounded-lg border bg-white p-3 transition-colors active:cursor-grabbing',
        dragging && 'scale-[1.02] border-brand opacity-70 ring-2 ring-brand/30',
        !dragging &&
          (course.invalid
            ? 'border-red-300 bg-red-50/50 ring-1 ring-red-200 hover:border-red-400'
            : 'border-line hover:border-brand/40'),
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="rounded-md bg-ink-primary px-1.5 py-0.5 font-mono text-[12px] font-semibold tracking-tight text-surface-page">
          {course.code}
        </span>
        <span className="rounded-sm bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-brand-ink ring-1 ring-inset ring-brand/20">
          {course.credits} cr
        </span>
      </div>

      <h4 className="mt-2 truncate text-[13px] font-semibold tracking-tight text-ink-primary" title={course.name}>
        {course.name}
      </h4>

      {course.prerequisites.length > 0 ? (
        <p
          className={cn(
            'mt-1.5 flex items-center gap-1 text-[10px] font-medium',
            course.invalid ? 'text-red-700' : 'text-ink-muted',
          )}
        >
          <ShieldAlert
            className={cn('size-3 shrink-0', course.invalid ? 'text-red-500' : 'text-amber-500')}
            aria-hidden
          />
          <span className="truncate" title={course.prerequisites.map((p) => p.code).join(', ')}>
            Requires {course.prerequisites.map((p) => p.code).join(', ')}
          </span>
        </p>
      ) : (
        <p className="mt-1.5 text-[10px] font-medium text-ink-subtle">No prerequisites</p>
      )}

      {course.invalid && (
        <p className="mt-1.5 rounded-md bg-red-100 px-2 py-1 text-[10px] font-semibold leading-relaxed text-red-800">
          Prerequisite must be in an earlier semester
        </p>
      )}

      <label className="mt-2 flex items-center gap-1.5 text-[10px] font-medium text-ink-subtle">
        <span className="sr-only">Move {course.code} to semester</span>
        <select
          value={course.semesterNumber}
          onChange={(e) => onMove(course.courseId, Number(e.target.value))}
          aria-label={`Move ${course.code} to semester`}
          className="h-7 max-w-full cursor-pointer rounded-md border border-line bg-white px-1.5 text-[11px] font-medium text-ink-secondary outline-none transition-colors hover:border-brand/40 focus:border-brand focus:ring-2 focus:ring-brand/15"
        >
          {targets.map((n) => (
            <option key={n} value={n}>
              {n === BOARD_POOL ? 'Pool' : `Sem ${n}`}
            </option>
          ))}
        </select>
      </label>
    </article>
  );
}
