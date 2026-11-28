// Board of the student's study plan: legend header + horizontally scrolling semester columns.

import { CalendarBlank as CalendarDays, FileXls as FileSpreadsheet } from '@phosphor-icons/react';
import { StudyPlanColumnView } from './StudyPlanColumnView';
import type { StudyPlanColumn } from './types';

interface BoardProps {
  columns: StudyPlanColumn[];
  columnCount: number;
  courseCount: number;
  totalCredits: number;
  dropTarget: number | null;
  onMove: (courseId: string, semesterNumber: number) => void;
  onDragState: (n: number | null) => void;
}

export default function StudyPlanBoard({
  columns,
  columnCount,
  courseCount,
  totalCredits,
  dropTarget,
  onMove,
  onDragState,
}: BoardProps) {
  return (
    <section aria-label="Study plan board" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-4 py-3 shadow-2xs">
        <h2 className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-ink-primary">
          <span className="flex size-8 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
            <CalendarDays className="size-4" aria-hidden />
          </span>
          Semester Board
          <span className="rounded-sm bg-surface-page px-2 py-0.5 text-[11px] font-semibold tabular-nums text-ink-secondary ring-1 ring-inset ring-line">
            {courseCount} courses · {totalCredits} cr
          </span>
        </h2>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Board legend">
          <li className="flex items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
            <span aria-hidden className="size-2.5 rounded-full bg-brand ring-2 ring-brand-soft" />
            Placed
          </li>
          <li className="flex items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
            <span aria-hidden className="size-2.5 rounded-full bg-ink-subtle ring-2 ring-line-soft" />
            Course Pool
          </li>
          <li className="flex items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
            <span aria-hidden className="size-2.5 rounded-full bg-red-500 ring-2 ring-red-100" />
            Prerequisite issue
          </li>
        </ul>
      </div>

      <div className="roadmap-scroll overflow-x-auto pb-3">
        <div className="flex items-stretch gap-4 rounded-lg border border-line bg-surface-page p-4">
          {columns.map((col) => (
            <StudyPlanColumnView
              key={col.number}
              number={col.number}
              courses={col.courses}
              columnCount={columnCount}
              isDropTarget={dropTarget === col.number}
              onMove={onMove}
              onDropCourse={(courseId, semesterNumber) => onMove(courseId, semesterNumber)}
              onDragState={onDragState}
            />
          ))}
        </div>
      </div>

      <p className="flex items-center gap-1.5 text-[11px] leading-relaxed text-ink-subtle">
        <FileSpreadsheet className="size-3.5 shrink-0" aria-hidden />
        Tip: drag a course card onto another semester column to move it — credits update instantly.
        Use the semester picker on a card for keyboard-friendly moves. Your draft is saved in this browser automatically.
      </p>
    </section>
  );
}
