// Single semester or Course Pool column with HTML5 drag-and-drop handling.

import { useRef, useState, type DragEvent } from 'react';
import { cn } from '@/shared/lib/utils';
import { BOARD_POOL } from '../../services/studentStudyPlanService';
import CourseCard from './CourseCard';
import type { ViewItem } from './types';
import { creditsOf } from './utils';

interface StudyPlanColumnViewProps {
  number: number;
  courses: ViewItem[];
  columnCount: number;
  isDropTarget: boolean;
  onMove: (courseId: string, semesterNumber: number) => void;
  onDropCourse: (courseId: string, semesterNumber: number) => void;
  onDragState: (n: number | null) => void;
}

export function StudyPlanColumnView({
  number,
  courses,
  columnCount,
  isDropTarget,
  onMove,
  onDropCourse,
  onDragState,
}: StudyPlanColumnViewProps) {
  const [dragOver, setDragOver] = useState(false);
  const dragDepth = useRef(0);
  const active = dragOver || isDropTarget;
  const isPool = number === BOARD_POOL;

  const handleDragEnter = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    dragDepth.current += 1;
    setDragOver(true);
    onDragState(number);
  };
  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDragOver(true);
  };
  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    dragDepth.current -= 1;
    if (dragDepth.current <= 0) {
      dragDepth.current = 0;
      setDragOver(false);
      onDragState(null);
    }
  };
  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    dragDepth.current = 0;
    setDragOver(false);
    onDragState(null);
    const courseId = event.dataTransfer.getData('text/plain');
    if (courseId) onDropCourse(courseId, number);
  };

  return (
    <section
      data-testid={isPool ? 'course-pool' : 'semester-column'}
      aria-label={isPool ? 'Course Pool' : `Semester ${number}`}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'relative flex w-[280px] shrink-0 snap-start flex-col rounded-lg border bg-white transition-colors',
        active
          ? 'border-brand ring-2 ring-brand/25'
          : isPool
            ? 'border-dashed border-line'
            : 'border-line shadow-2xs',
      )}
    >
      <header
        className={cn(
          'flex items-center justify-between gap-2 rounded-t-lg border-b px-3.5 py-3 transition-colors',
          active
            ? 'border-brand/20 bg-brand text-white'
            : isPool
              ? 'border-line bg-surface-page'
              : 'border-line bg-brand-soft/60',
        )}
      >
        <h3 className={cn('text-sm font-semibold tracking-tight', active ? 'text-white' : 'text-ink-primary')}>
          {isPool ? 'Course Pool' : `Semester ${number}`}
        </h3>
        <span
          className={cn(
            'rounded-sm px-2 py-0.5 text-[11px] font-semibold tabular-nums',
            active
              ? 'bg-white/20 text-white ring-1 ring-inset ring-white/40'
              : 'bg-white text-ink-secondary ring-1 ring-inset ring-line',
          )}
        >
          {creditsOf(courses)} cr
        </span>
      </header>

      <div className={cn('flex min-h-24 flex-1 flex-col gap-2.5 p-3 transition-colors', active && 'bg-brand-soft/40')}>
        {courses.length === 0 ? (
          <div
            className={cn(
              'flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-3 py-8 text-center transition-colors',
              active
                ? 'border-brand bg-white text-brand-ink'
                : 'border-line text-ink-subtle',
            )}
          >
            <span className="text-[11px] font-medium leading-relaxed">
              {active ? (isPool ? 'Release to unplace' : 'Release to drop here') : isPool ? 'Pool is empty' : 'No courses yet'}
              <br />
              <span className={cn('font-medium', active ? 'text-brand-ink' : 'text-ink-subtle')}>
                {active && !isPool ? `Course moves to Semester ${number}` : 'Drag a course here'}
              </span>
            </span>
          </div>
        ) : (
          courses.map((course) => (
            <CourseCard key={course.courseId} course={course} columnCount={columnCount} onMove={onMove} />
          ))
        )}
      </div>

      <footer
        className={cn(
          'rounded-b-lg border-t px-3.5 py-2.5',
          active ? 'border-brand/20 bg-brand-soft' : 'border-line-soft bg-surface-page',
        )}
      >
        <p className="flex items-center justify-between text-[11px] text-ink-muted">
          <span className="font-medium">{courses.length} course{courses.length === 1 ? '' : 's'}</span>
          <span className={cn('font-semibold tabular-nums', active ? 'text-brand-ink' : 'text-ink-secondary')}>
            {creditsOf(courses)} credits
          </span>
        </p>
      </footer>
    </section>
  );
}
