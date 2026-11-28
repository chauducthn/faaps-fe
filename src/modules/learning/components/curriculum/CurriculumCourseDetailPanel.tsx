import { useState, type ReactNode } from 'react';
import { ArrowSquareOut, BookOpen, CaretDown, GitBranch, GraduationCap, Info } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import { CourseWorkloadCard } from '../../../academic/components/CourseWorkloadCard';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { CourseDetail } from '../../../academic/types/course';
import type { EffectiveCurriculumCourse } from './curriculumBlockRules';
import { classifyStatus, type AttemptSummary } from './curriculumCourseHelpers';
import { CourseRelationsContent } from './CourseRelationsContent';
import { FormattedCourseText } from './FormattedCourseText';
import { studentTagClass } from '@/shared/components/learning/studentStyles';

interface Props {
  selected: EffectiveCurriculumCourse | null;
  termLabel?: string;
  detail: CourseDetail | null;
  curriculumCodes?: Set<string>;
  transcriptRow?: TranscriptRow;
  attemptHistory?: AttemptSummary;
  isLoading: boolean;
  onNavigate: (code: string) => void;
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

export function CurriculumCourseDetailPanel(props: Props) {
  const {
    selected, termLabel, detail, curriculumCodes, transcriptRow, attemptHistory,
    isLoading, onNavigate,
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

  return (
    <aside className="flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs lg:h-full">
      <div className="shrink-0 border-b border-line-soft p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-brand-soft px-2.5 py-1 font-mono text-sm font-semibold tracking-tight text-brand-ink ring-1 ring-inset ring-brand/20">
              {selected.code}
            </span>
            <span
              className={cn(
                studentTagClass,
                'bg-surface-page font-mono text-[11px] text-ink-secondary ring-1 ring-inset ring-line',
              )}
            >
              {termLabel ?? `Sem ${selected.semesterNumber}`}
            </span>
            <span
              className={cn(
                studentTagClass,
                'bg-surface-page font-mono text-[11px] text-ink-secondary ring-1 ring-inset ring-line',
              )}
            >
              {(detail?.credits ?? selected.credits)}{' '}
              {(detail?.credits ?? selected.credits) === 1 ? 'credit' : 'credits'}
            </span>
          </div>
          {attempts.length > 0 ? (
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {attempts.map((a) => {
                const kind = classifyStatus(a);
                const dotCls = kind === 'PASSED' ? 'bg-emerald-500' : kind === 'FAILED' ? 'bg-red-500' : 'bg-brand';
                const pillCls =
                  kind === 'PASSED'
                    ? 'border-emerald-200/80 bg-emerald-50/70 text-emerald-700'
                    : kind === 'FAILED'
                      ? 'border-red-200/80 bg-red-50/70 text-red-700'
                      : 'border-brand/20 bg-brand-soft text-brand-ink';
                const detailLabel =
                  a.finalScore != null
                    ? a.finalScore.toFixed(1)
                    : kind === 'PASSED'
                      ? 'Pass/Fail'
                      : kind === 'FAILED'
                        ? 'Failed'
                        : 'Studying';
                const isEquiv = a.courseCode.trim().toUpperCase() !== selected.code.trim().toUpperCase();
                return (
                  <span
                    key={`${a.id}-${a.attemptNumber}`}
                    title={`Try #${a.attemptNumber}${isEquiv ? ` (${a.courseCode})` : ''}`}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[11px] font-semibold',
                      pillCls,
                    )}
                  >
                    <span className={cn('size-1.5 rounded-full', dotCls)} />
                    <span>{a.semesterCode || a.semesterName}</span>
                    {attempts.length > 1 && <span className="opacity-70">#{a.attemptNumber}</span>}
                    {isEquiv && <span className="opacity-80">({a.courseCode})</span>}
                    <span className="opacity-50">·</span>
                    <span>{detailLabel}</span>
                  </span>
                );
              })}
            </div>
          ) : (
            <CourseStatusPill row={transcriptRow} />
          )}
        </div>

        <div className="mt-2.5 flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold tracking-tight leading-snug text-ink-primary">
            {detail?.name ?? selected.name}
          </h3>
          {detail?.materialLink && (
            <a
              href={detail.materialLink}
              target="_blank"
              rel="noopener noreferrer"
              title="Open FLM Syllabus / Materials"
              aria-label="Open FLM Syllabus / Materials"
              className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-brand/25 bg-brand-soft text-brand-ink transition-colors hover:bg-brand-soft-strong"
            >
              <ArrowSquareOut className="size-4" aria-hidden />
            </a>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          {selected.groupName ? (
            <span
              className={cn(
                studentTagClass,
                'bg-surface-page text-ink-secondary ring-1 ring-inset ring-line',
              )}
            >
              <GraduationCap className="size-3.5" aria-hidden /> {selected.groupName}
            </span>
          ) : (
            <span
              className={cn(
                studentTagClass,
                'bg-surface-page text-ink-secondary ring-1 ring-inset ring-line',
              )}
            >
              {selected.mandatory ? 'Mandatory' : 'Elective'}
            </span>
          )}
        </div>
      </div>

      <div key={selected.code} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4 text-xs">
        {isLoading && (
          <div className="space-y-2">
            <div className="h-4 w-3/4 animate-pulse rounded-sm bg-line-soft" />
            <div className="h-14 w-full animate-pulse rounded-md bg-line-soft" />
          </div>
        )}

        {workload && <CourseWorkloadCard workload={workload} compact />}

        {(prereqs.length > 0 || replacements.length > 0 || referencedBy.length > 0) && (
          <DetailAccordion
            title="Relations"
            icon={<GitBranch className="size-3.5 text-brand" aria-hidden />}
            badge={prereqs.length + replacements.length + referencedBy.length}
            defaultOpen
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
          <DetailAccordion title="Description" icon={<Info className="size-3.5 text-brand" aria-hidden />} defaultOpen>
            <FormattedCourseText text={detail.description} />
          </DetailAccordion>
        )}

        {detail?.learningOutcomes && (
          <DetailAccordion title="Learning Outcomes">
            <FormattedCourseText text={detail.learningOutcomes} />
          </DetailAccordion>
        )}
      </div>
    </aside>
  );
}
