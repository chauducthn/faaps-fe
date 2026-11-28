// Curricula cards view for AdvisorAcademicLookup.

import { CaretRight as ChevronRight, GraduationCap } from '@phosphor-icons/react';
import type { LookupCurriculum } from '../../types/academic-lookup';
import { cn } from '@/shared/lib/utils';
import { StatusPill } from '../../../../shared/components/ui/StatusPill';
import { studentEyebrowClass, studentTagBrandClass, studentTagNeutralClass } from '@/shared/components/learning/studentStyles';

interface CurriculaViewProps {
  curricula: LookupCurriculum[];
  isLoading: boolean;
  isError: boolean;
  expandedCurr: string | null;
  onToggleExpand: (id: string | null) => void;
  onOpenCourseByCode: (code: string) => void;
  onRetry: () => void;
}

export function CurriculaLookupView({
  curricula,
  isLoading,
  isError,
  expandedCurr,
  onToggleExpand,
  onOpenCourseByCode,
  onRetry,
}: CurriculaViewProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg bg-surface-page" />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-medium text-red-800">
        Could not load curricula.{' '}
        <button type="button" onClick={onRetry} className="font-semibold hover:underline">
          Retry
        </button>
      </div>
    );
  }
  if (curricula.length === 0) {
    return (
      <p className="rounded-lg border border-line bg-surface-page px-4 py-10 text-center text-sm font-medium text-ink-muted">
        No curricula found.
      </p>
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {curricula.map((curr) => {
        const expanded = expandedCurr === curr.id;
        return (
          <article
            key={curr.id}
            className="flex flex-col rounded-lg border border-line bg-white p-5 shadow-2xs transition-colors hover:border-ink-subtle/50"
          >
            <div className="flex items-start justify-between gap-2">
              <StatusPill tone="brand" className="gap-1.5 px-2.5 py-1">
                <GraduationCap className="size-3.5" aria-hidden />
                {curr.majorCode} · {curr.version}
              </StatusPill>
              <span className={studentTagNeutralClass}>{curr.totalCredits} credits</span>
            </div>
            <h3 className="mt-2.5 text-[15px] font-semibold tracking-tight text-ink-primary">{curr.name}</h3>
            <p className="mt-0.5 text-sm font-medium text-ink-muted">{curr.majorName}</p>

            {expanded && (
              <div className="mt-4 space-y-3 border-t border-line pt-4">
                {curr.semesters.map((s) => (
                  <div key={s.semesterNumber}>
                    <p className={studentEyebrowClass}>Semester {s.semesterNumber}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {s.courses.map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => onOpenCourseByCode(code)}
                          title="View course detail"
                          className="rounded-sm bg-surface-page px-2.5 py-1.5 text-xs font-medium text-ink-secondary ring-1 ring-inset ring-line transition-colors hover:bg-brand-soft hover:text-brand-ink"
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => onToggleExpand(expanded ? null : curr.id)}
              className="mt-4 inline-flex h-9 items-center gap-1 rounded-md px-2 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft"
            >
              {expanded ? 'Collapse' : `View ${curr.semesters.length} semesters`}
              <ChevronRight className={cn('size-4 transition-transform', expanded && 'rotate-90')} aria-hidden />
            </button>
          </article>
        );
      })}
    </div>
  );
}
