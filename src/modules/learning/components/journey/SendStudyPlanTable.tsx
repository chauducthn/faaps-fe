// Course table of the Send Study Plan modal, grouped by semester with a per-term filter.

import { Fragment, useMemo, useState } from 'react';
import { cn } from '@/shared/lib/utils';
import { TableBody, TableCell, TableHead, TableRow, TableShell } from '@/shared/components/common/table/TablePrimitives';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import type { RoadmapCourse, RoadmapSemester } from '../../../ai/types/ai-student';
import { termLabel } from './SendStudyPlanSummary';

const ALL = 'ALL';

export function SendStudyPlanTable({ terms }: { terms: RoadmapSemester[] }) {
  const [selected, setSelected] = useState<string>(ALL);
  const active = selected !== ALL && terms.some((t) => termLabel(t) === selected) ? selected : ALL;
  const visible = useMemo(() => (active === ALL ? terms : terms.filter((t) => termLabel(t) === active)), [active, terms]);
  const courseCount = visible.reduce((sum, t) => sum + t.courses.length, 0);
  const credits = visible.reduce((sum, t) => sum + t.totalCredits, 0);

  return (
    <section aria-label="Planned courses" className="overflow-hidden rounded-lg border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-page px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter by semester">
          <FilterChip active={active === ALL} onClick={() => setSelected(ALL)} label={`All semesters (${terms.length})`} />
          {terms.map((term) => (
            <FilterChip
              key={termLabel(term)}
              active={active === termLabel(term)}
              onClick={() => setSelected(termLabel(term))}
              label={termLabel(term)}
            />
          ))}
        </div>
        <span className="text-xs font-medium tabular-nums text-ink-muted">
          {courseCount} {courseCount === 1 ? 'course' : 'courses'} · {credits} credits
        </span>
      </div>

      <div className="max-h-80 overflow-y-auto overscroll-contain">
        <TableShell stickyHeader>
          <thead>
            <tr>
              <TableHead className="w-28">Code</TableHead>
              <TableHead>Course</TableHead>
              <TableHead className="w-26">Type</TableHead>
              <TableHead align="right" className="w-20">Credits</TableHead>
            </tr>
          </thead>
          <TableBody>
            {visible.map((term) => (
              <Fragment key={termLabel(term)}>
                <TermHeaderRow term={term} />
                {term.courses.map((course) => (
                  <CourseRow key={`${termLabel(term)}-${course.courseId}`} course={course} />
                ))}
              </Fragment>
            ))}
          </TableBody>
        </TableShell>
      </div>
    </section>
  );
}

function TermHeaderRow({ term }: { term: RoadmapSemester }) {
  return (
    <tr className="bg-surface-page/80">
      <td colSpan={4} className="border-y border-line-soft px-4 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="rounded-sm bg-white px-2 py-0.5 font-mono text-xs font-semibold text-ink-primary ring-1 ring-inset ring-line">
              {termLabel(term)}
            </span>
            {term.title && <span className="truncate text-xs font-medium text-ink-secondary">{term.title}</span>}
          </div>
          <span className="text-xs tabular-nums text-ink-muted">
            {term.courses.length} {term.courses.length === 1 ? 'course' : 'courses'} ·{' '}
            <span className="font-semibold text-ink-primary">{term.totalCredits} cr</span>
          </span>
        </div>
      </td>
    </tr>
  );
}

function CourseRow({ course }: { course: RoadmapCourse }) {
  return (
    <TableRow>
      <TableCell className="whitespace-nowrap pl-6 font-mono text-xs font-semibold text-ink-primary">{course.courseCode}</TableCell>
      <TableCell className="min-w-55">
        <p className="font-medium text-ink-primary">{course.courseName}</p>
        {course.categoryName && <p className="mt-0.5 text-xs text-ink-muted">{course.categoryName}</p>}
      </TableCell>
      <TableCell className="whitespace-nowrap">
        <CourseTypePill course={course} />
      </TableCell>
      <TableCell align="right" className="font-medium tabular-nums text-ink-primary">{course.credits}</TableCell>
    </TableRow>
  );
}

function CourseTypePill({ course }: { course: RoadmapCourse }) {
  if (course.retake) return <StatusPill tone="warning">Retake</StatusPill>;
  if (course.isMandatory) return <StatusPill tone="brand">Core</StatusPill>;
  return <StatusPill tone="neutral">Elective</StatusPill>;
}

function FilterChip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'inline-flex items-center rounded-sm px-2.5 py-1 text-xs font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
        active
          ? 'bg-brand-soft text-brand-ink ring-1 ring-inset ring-brand/25'
          : 'bg-white text-ink-secondary ring-1 ring-inset ring-line hover:bg-surface-hover hover:text-ink-primary',
      )}
    >
      {label}
    </button>
  );
}
