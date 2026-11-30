import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowCounterClockwise, ArrowLeft, FloppyDisk, SpinnerGap } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { toastBadRequest } from '../../../../shared/lib/apiError';
import { StatusBadge } from '../StatusBadge';
import {
  CURRICULUM_QUERY_KEYS,
  useCurriculum,
  useCurriculumCourses,
} from '../../../academic/hooks/queries/useCurriculumsQuery';
import type { CourseSummary } from '../../../academic/types/course';
import type { CurriculumCourseItem } from '../../../academic/types/curriculum';
import { curriculumService } from '../../services/curriculum.service';
import { CoursePoolPanel } from './CoursePoolPanel';
import { CurriculumTermsPanel } from './CurriculumTermsPanel';
import {
  buildDraftCourseItem,
  calculateCountedCredits,
  computeCurriculumDiff,
  formatDiffSummary,
} from './curriculumDraftDiff';

interface Props {
  cohortId: string;
  onBackToCohorts: () => void;
}

export function CohortCurriculumWorkspace({ cohortId, onBackToCohorts }: Props) {
  const queryClient = useQueryClient();
  const [targetTerm, setTargetTerm] = useState(1);
  const [draftCourses, setDraftCourses] = useState<CurriculumCourseItem[] | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const curriculum = useCurriculum(cohortId);
  const coursesQuery = useCurriculumCourses(cohortId);

  useEffect(() => {
    setDraftCourses(null);
  }, [cohortId]);

  const serverCourses = coursesQuery.data ?? [];
  const courses = draftCourses ?? serverCourses;

  const diff = useMemo(
    () => computeCurriculumDiff(serverCourses, courses),
    [serverCourses, courses],
  );

  const placedTerms = useMemo(
    () => new Map(courses.map((c) => [c.courseId, c.semesterNumber])),
    [courses],
  );

  const addedCourseIds = useMemo(
    () => new Set(diff.added.map((c) => c.courseId)),
    [diff.added],
  );

  const movedCourseIds = useMemo(
    () => new Set(diff.moved.map((c) => c.courseId)),
    [diff.moved],
  );

  useEffect(() => {
    if (!diff.hasChanges) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [diff.hasChanges]);

  const handleAddCourse = (course: CourseSummary, semesterNumber: number) => {
    setDraftCourses((prev) => {
      const base = prev ?? serverCourses;
      if (base.some((c) => c.courseId === course.id)) return base;
      const original = serverCourses.find((c) => c.courseId === course.id);
      return [...base, buildDraftCourseItem(cohortId, course, semesterNumber, original)];
    });
  };

  const handleMoveCourse = (courseId: string, semesterNumber: number) => {
    setDraftCourses((prev) => {
      const base = prev ?? serverCourses;
      return base.map((c) => (c.courseId === courseId ? { ...c, semesterNumber } : c));
    });
  };

  const handleRemoveCourse = (courseId: string) => {
    setDraftCourses((prev) => {
      const base = prev ?? serverCourses;
      return base.filter((c) => c.courseId !== courseId);
    });
  };

  const handleReset = () => {
    if (!diff.hasChanges || isSaving) return;
    setDraftCourses(null);
    toast.info('Unsaved changes discarded');
  };

  if (curriculum.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-16 animate-pulse rounded-lg bg-line-soft" />
        <div className="admin-fill">
          <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)]">
            <div className="min-h-[18rem] animate-pulse rounded-lg bg-line-soft lg:col-span-5" />
            <div className="min-h-[18rem] animate-pulse rounded-lg bg-line-soft lg:col-span-7" />
          </div>
        </div>
      </div>
    );
  }

  if (curriculum.isError || !curriculum.data) {
    return (
      <div className="rounded-lg border border-line bg-white px-6 py-12 text-center">
        <p className="text-sm font-semibold text-ink-primary">Could not load cohort curriculum.</p>
        <button
          type="button"
          onClick={onBackToCohorts}
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3.5 text-[13px] font-medium text-ink-secondary hover:bg-surface-hover"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back to cohorts
        </button>
      </div>
    );
  }

  const item = curriculum.data;
  const usedCredits = calculateCountedCredits(courses);
  const creditLimit = item.majorTotalCredits ?? 0;
  const isOverCreditLimit = creditLimit > 0 && usedCredits > creditLimit;

  const handleSave = async () => {
    if (!diff.hasChanges || isSaving) return;
    if (isOverCreditLimit) {
      toast.error(`Total course credits (${usedCredits}) cannot exceed major credit limit (${creditLimit}).`);
      return;
    }

    setIsSaving(true);
    try {
      for (const removed of diff.removed) {
        await curriculumService.removeCourse(cohortId, removed.courseId);
      }

      const sortedMoves = [...diff.moved].sort((a, b) =>
        a.toSemester === 0 ? -1 : b.toSemester === 0 ? 1 : 0,
      );
      for (const moved of sortedMoves) {
        await curriculumService.updateCourse(cohortId, moved.courseId, {
          semesterNumber: moved.toSemester,
          isMandatory: moved.isMandatory,
          groupName: moved.groupName,
        });
      }

      const addedByTerm = new Map<number, string[]>();
      for (const added of diff.added) {
        const list = addedByTerm.get(added.semesterNumber) ?? [];
        list.push(added.courseId);
        addedByTerm.set(added.semesterNumber, list);
      }
      for (const [semesterNumber, courseIds] of addedByTerm.entries()) {
        for (let i = 0; i < courseIds.length; i += 100) {
          await curriculumService.addCourses(cohortId, {
            courseIds: courseIds.slice(i, i + 100),
            semesterNumber,
            isMandatory: true,
          });
        }
      }

      await queryClient.invalidateQueries({ queryKey: CURRICULUM_QUERY_KEYS.all });
      setDraftCourses(null);
      toast.success('Curriculum changes saved', { description: formatDiffSummary(diff) });
    } catch (error) {
      toastBadRequest(error);
      await queryClient.invalidateQueries({ queryKey: CURRICULUM_QUERY_KEYS.all });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToCohorts}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover"
          >
            <ArrowLeft className="size-3.5" aria-hidden /> Cohorts
          </button>
          <div className="h-5 w-px bg-line" aria-hidden />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold tracking-tight text-ink-primary">
                {item.majorCode} {item.version} — {item.majorName}
              </h2>
              <StatusBadge status={item.status} />
            </div>
            <p className="text-xs text-ink-muted">
              {item.effectiveFromSemesterCode}
              {item.effectiveToSemesterCode ? ` → ${item.effectiveToSemesterCode}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {diff.hasChanges && (
            <span
              className="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200"
              title={formatDiffSummary(diff)}
            >
              {diff.totalChanges} unsaved {diff.totalChanges === 1 ? 'change' : 'changes'}
            </span>
          )}

          <div
            className={cn(
              'flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold tabular-nums',
              isOverCreditLimit
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-line bg-surface-page text-ink-secondary',
            )}
          >
            <span>Credits:</span>
            <span
              className={
                isOverCreditLimit
                  ? 'text-red-700'
                  : creditLimit > 0 && usedCredits >= creditLimit
                    ? 'text-brand-ink'
                    : 'text-ink-primary'
              }
            >
              {creditLimit > 0 ? `${usedCredits} / ${creditLimit}` : usedCredits}
            </span>
          </div>

          <button
            type="button"
            disabled={!diff.hasChanges || isSaving}
            onClick={handleReset}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-brand hover:text-brand-ink disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-line disabled:hover:text-ink-secondary"
          >
            <ArrowCounterClockwise className="size-3.5" aria-hidden /> Reset
          </button>

          <button
            type="button"
            disabled={!diff.hasChanges || isSaving}
            onClick={() => void handleSave()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-brand px-3.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isSaving ? (
              <SpinnerGap className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <FloppyDisk className="size-3.5" aria-hidden />
            )}
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      <div className="admin-fill">
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)]">
          <div className="flex min-h-0 flex-col lg:col-span-5">
            <CoursePoolPanel
              placedTerms={placedTerms}
              targetTerm={targetTerm}
              onTargetTermChange={setTargetTerm}
              onAddCourse={handleAddCourse}
              disabled={isSaving}
            />
          </div>
          <div className="flex min-h-0 flex-col lg:col-span-7">
            <CurriculumTermsPanel
              courses={courses}
              targetTerm={targetTerm}
              onSelectTerm={setTargetTerm}
              onMoveCourse={handleMoveCourse}
              onRemoveCourse={handleRemoveCourse}
              disabled={isSaving}
              addedCourseIds={addedCourseIds}
              movedCourseIds={movedCourseIds}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
