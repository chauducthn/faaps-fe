import { useState, type ReactNode } from 'react';
import { ArrowSquareOut, BookOpen, CaretDown, GitBranch, GraduationCap, Info } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import { CourseWorkloadCard } from '../../../academic/components/CourseWorkloadCard';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { CourseDetail } from '../../../academic/types/course';
import type { EffectiveCurriculumCourse } from './curriculumBlockRules';
import { classifyStatus, type AttemptSummary } from './curriculumCourseHelpers';
import { AttemptHistoryTag } from './AttemptHistoryTag';
import { CourseRelationsContent } from './CourseRelationsContent';
import { FormattedCourseText } from './FormattedCourseText';

interface Props {
  selected: EffectiveCurriculumCourse | null;
  termLabel?: string;
  detail: CourseDetail | null;
  curriculumCodes?: Set<string>;
  transcriptRow?: TranscriptRow;
  attemptHistory?: AttemptSummary;
  isLoading: boolean;
  onNavigate: (code: string) => void;
  /**
   * Only the detail sections (workload, relations, description, learning outcomes), without the card and the
   * course header: for a page that already shows the course, such as the Course Learning Plan.
   */
  embedded?: boolean;
}

function CourseStatusPill({ row }: { row?: TranscriptRow }) {
  const kind = classifyStatus(row);
  const tone = kind === 'PASSED' ? 'success' : kind === 'IN_PROGRESS' ? 'brand' : kind === 'FAILED' ? 'danger' : 'neutral';
  const label = kind === 'PASSED' ? 'Passed' : kind === 'IN_PROGRESS' ? 'Studying' : kind === 'FAILED' ? 'Failed' : 'Not taken';
  return <StatusPill tone={tone}>{label}</StatusPill>;
}

function DetailAccordion({
  title,
  icon,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  icon?: ReactNode;
  badge?: string | number;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface-page">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors hover:bg-surface-hover"
      >
        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
          {icon}
          {title}
          {badge !== undefined && (
            <span className="rounded-sm bg-line-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-ink-secondary">
              {badge}
            </span>
          )}
        </span>
        <CaretDown
          className={cn('size-3.5 shrink-0 text-ink-subtle transition-transform duration-200', open && 'rotate-180')}
          aria-hidden
        />
      </button>
      {open && <div className="border-t border-line-soft bg-white px-3 py-3">{children}</div>}
    </div>
  );
}
/** A middle dot between items of a meta line. */
function MetaDot() {
  return <span className="shrink-0 text-ink-subtle" aria-hidden>·</span>;
}

export function CurriculumCourseDetailPanel(props: Props) {
  const {
    selected, termLabel, detail, curriculumCodes, transcriptRow, attemptHistory,
    isLoading, onNavigate, embedded = false,
  } = props;
  if (!selected) {
    return (
      <div className="flex h-full min-h-[340px] flex-col items-center justify-center rounded-lg border border-dashed border-line bg-surface-page p-6 text-center">
        <span className="flex size-11 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
          <BookOpen className="size-5" aria-hidden />
        </span>
        <p className="mt-3 text-sm font-semibold tracking-tight text-ink-primary">Select a course</p>
        <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-muted">
          Click any course card on the left to view credits, prerequisites, syllabus link, and schedule options.
        </p>
      </div>
    );
  }

  const inCurriculum = (code: string) => !curriculumCodes || curriculumCodes.has(code.trim().toUpperCase());
  const prereqs = (detail?.relations ?? []).filter((r) => r.kind === 'PREREQUISITE' && inCurriculum(r.otherCourseCode));
  const replacements = (detail?.relations ?? []).filter((r) => r.kind === 'REPLACEMENT');
  const referencedBy = (detail?.referencedBy ?? []).filter((r) => inCurriculum(r.courseCode));
  const attempts = attemptHistory?.attempts ?? [];
  const workload = detail?.workload ?? selected.workload ?? null;
  const courseName = detail?.name ?? selected.name;
  const credits = detail?.credits ?? selected.credits;
  const planTerm = termLabel ?? `Sem ${selected.semesterNumber}`;
  // The attempt pills already name the term the course was taken in; do not repeat it.
  const showTermLabel = !attempts.some((a) => (a.semesterCode || a.semesterName) === planTerm);

  const sections = (
    <div className="space-y-2.5 text-xs">
      {isLoading && (
        <div className="space-y-2">
          <div className="h-4 w-3/4 animate-pulse rounded-sm bg-line-soft" />
          <div className="h-14 w-full animate-pulse rounded-md bg-line-soft" />
        </div>
      )}

      {workload && <CourseWorkloadCard workload={workload} compact collapsible defaultOpen />}

      {(prereqs.length > 0 || replacements.length > 0 || referencedBy.length > 0) && (
        <DetailAccordion
          title="Relations"
          icon={<GitBranch className="size-3.5 text-brand" aria-hidden />}
          badge={prereqs.length + replacements.length + referencedBy.length}
        >
          <CourseRelationsContent
            prereqs={prereqs}
            replacements={replacements}
            referencedBy={referencedBy}
            onNavigate={onNavigate}
          />
        </DetailAccordion>
      )}

      {detail?.description && (
        <DetailAccordion title="Description" icon={<Info className="size-3.5 text-brand" aria-hidden />}>
          <FormattedCourseText text={detail.description} />
        </DetailAccordion>
      )}

      {detail?.learningOutcomes && (
        <DetailAccordion title="Learning Outcomes">
          <FormattedCourseText text={detail.learningOutcomes} />
        </DetailAccordion>
      )}
    </div>
  );

  if (embedded) return <div key={selected.code}>{sections}</div>;

  return (
    <aside className="flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs lg:h-full">
      <div className="shrink-0 border-b border-line-soft px-4 py-3">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[15px] font-semibold leading-snug tracking-tight text-ink-primary" title={courseName}>
              {courseName}
            </h3>
            {/* One meta line instead of a row of boxed tags. */}
            <p className="mt-1 flex min-w-0 items-center gap-x-1.5 whitespace-nowrap text-xs text-ink-muted">
              <span className="shrink-0 rounded-sm bg-brand-soft px-1.5 py-px font-mono text-[11px] font-semibold text-brand-ink ring-1 ring-inset ring-brand/20">
                {selected.code}
              </span>
              {showTermLabel && (
                <>
                  <MetaDot />
                  <span className="shrink-0 font-mono">{planTerm}</span>
                </>
              )}
              <MetaDot />
              <span className="shrink-0 tabular-nums">
                {credits} {credits === 1 ? 'credit' : 'credits'}
              </span>
              <MetaDot />
              {selected.groupName ? (
                <span className="inline-flex min-w-0 items-center gap-1" title={selected.groupName}>
                  <GraduationCap className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{selected.groupName}</span>
                </span>
              ) : (
                <span className="shrink-0">{selected.mandatory ? 'Mandatory' : 'Elective'}</span>
              )}
            </p>
          </div>

          <div className="flex shrink-0 items-start gap-1.5">
            {attempts.length > 0 ? (
              <AttemptHistoryTag attempts={attempts} courseCode={selected.code} />
            ) : (
              <CourseStatusPill row={transcriptRow} />
            )}
            {detail?.materialLink && (
              <a
                href={detail.materialLink}
                target="_blank"
                rel="noopener noreferrer"
                title="Open FLM Syllabus / Materials"
                aria-label="Open FLM Syllabus / Materials"
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-md border border-line text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary"
              >
                <ArrowSquareOut className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
        </div>
      </div>

      <div key={selected.code} className="min-h-0 flex-1 overflow-y-auto p-4">
        {sections}
      </div>
    </aside>
  );
}
