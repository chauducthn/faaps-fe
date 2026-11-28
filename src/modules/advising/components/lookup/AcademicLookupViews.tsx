// Courses catalog table view for AdvisorAcademicLookup.

import { BookBookmark as BookMarked, Stack as Layers } from '@phosphor-icons/react';
import { WorkloadBadge } from '../../../academic/components/WorkloadBadge';
import { Pagination } from '../../../management/components/Pagination';
import { StaticTable, type StaticColumn } from '../../../../shared/components/common/table/StaticTable';
import { StatusPill, type StatusPillTone } from '../../../../shared/components/ui/StatusPill';
import type { LookupCourse } from '../../types/academic-lookup';
import { cn } from '@/shared/lib/utils';

const CATEGORY_TONE: Record<string, StatusPillTone> = {
  Core: 'brand',
  Foundation: 'neutral',
  Project: 'neutral',
  Elective: 'success',
  Internship: 'warning',
};

interface CoursesViewProps {
  rows: LookupCourse[];
  total: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  isError: boolean;
  onPageChange: (page: number) => void;
  onOpenCourse: (course: LookupCourse) => void;
  onRetry: () => void;
}

export function CoursesLookupView({
  rows,
  total,
  page,
  pageSize,
  isLoading,
  isError,
  onPageChange,
  onOpenCourse,
  onRetry,
}: CoursesViewProps) {
  const columns: StaticColumn<LookupCourse>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (course) => (
        <span className="inline-flex items-center rounded-sm bg-surface-page px-2 py-0.5 text-xs font-medium ring-1 ring-inset ring-line">
          {course.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Course',
      render: (course) => (
        <span className="block max-w-64">
          <button
            type="button"
            onClick={() => onOpenCourse(course)}
            className="block max-w-full truncate text-left text-[15px] font-semibold tracking-tight text-ink-primary hover:text-brand hover:underline"
          >
            {course.name}
          </button>
          <span className="mt-0.5 line-clamp-1 block text-sm font-medium text-ink-muted">{course.description}</span>
        </span>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (course) => (
        <StatusPill tone={CATEGORY_TONE[course.category] ?? 'neutral'} className="whitespace-nowrap px-2.5 py-1">
          {course.category}
        </StatusPill>
      ),
    },
    {
      key: 'credits',
      header: 'Credits',
      align: 'right',
      render: (course) => <span className="font-semibold tabular-nums text-ink-primary">{course.credits}</span>,
    },
    {
      key: 'workload',
      header: 'Workload',
      render: (course) => <WorkloadBadge workload={course.workload} />,
    },
    {
      key: 'detail',
      header: 'Detail',
      align: 'right',
      render: (course) => (
        <button
          type="button"
          onClick={() => onOpenCourse(course)}
          className={cn(
            'inline-flex h-9 items-center gap-1.5',
            'whitespace-nowrap rounded-md bg-brand px-4',
            'text-sm font-semibold text-white',
            'transition-colors hover:bg-brand-hover',
          )}
        >
          <Layers className="size-4" aria-hidden />
          Syllabus
        </button>
      ),
    },
  ];

  return (
    <>
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-md bg-surface-page" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-medium text-red-800">
          Could not load courses.{' '}
          <button type="button" onClick={onRetry} className="font-semibold hover:underline">
            Retry
          </button>
        </div>
      ) : (
        <div className="w-full overflow-x-auto rounded-lg border border-line">
          <StaticTable
            columns={columns}
            rows={rows}
            rowKey={(course) => course.id}
            emptyTitle="No courses match your filters."
            emptyDescription="Try a different keyword or category."
            emptyIcon={<BookMarked className="size-5" aria-hidden />}
          />
        </div>
      )}
      <div className="mt-5">
        <Pagination page={page} pageSize={pageSize} total={total} noun="courses" onChange={onPageChange} bare />
      </div>
    </>
  );
}
