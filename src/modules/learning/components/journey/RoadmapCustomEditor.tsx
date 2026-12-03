import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';
import type { JourneyProgress } from '../../../ai/components/RoadmapTimeline';
import type { RoadmapCourse, RoadmapVersionKind, StudyRoadmap } from '../../../ai/types/ai-student';
import {
  studentEyebrowClass,
  studentPaneScrollClass,
  studentPrimaryButtonClass,
  studentSecondaryButtonClass,
} from '@/shared/components/learning/studentStyles';
import type { EligibilityResult } from '../curriculum/curriculumBlockRules';
import { CurriculumTermBar } from '../curriculum/CurriculumTermBar';
import { buildCustomPreview, buildCustomTermTabs, buildTermOptions, computeProjectedGpa, parseScoreInput } from './customRoadmapPreview';
import { CustomRoadmapTermSection, SOFT_CREDIT_LIMIT } from './CustomRoadmapTermSection';

const ALL_TAB = 'ALL';
const NOOP_VALIDATE = (): EligibilityResult => ({ eligible: true, suggestedMode: 'CUSTOM' });

interface Props {
  base: StudyRoadmap;
  basedOn: RoadmapVersionKind;
  isSaving: boolean;
  leading?: ReactNode;
  progress?: JourneyProgress;
  onPreviewChange?: (preview: StudyRoadmap) => void;
  onCancel: () => void;
  onSave: (
    terms: { semesterCode: string; courseIds: string[] }[],
    targetGpa: number | null,
    courseTargetScores: Record<string, number>,
  ) => void;
}

/**
 * Lets students rearrange courses across terms and fine-tune per-course target GPA,
 * using the same sliding semester strip and 2-column course card grid as RoadmapJourneyBoard.
 */
export function RoadmapCustomEditor({ base, basedOn, isSaving, leading, progress, onPreviewChange, onCancel, onSave }: Props) {
  const courses = useMemo(() => {
    const list: { course: RoadmapCourse; term: string }[] = [];
    for (const s of base.semesters) {
      for (const c of s.courses) list.push({ course: c, term: s.semesterCode ?? '' });
    }
    return list;
  }, [base]);

  const [termById, setTermById] = useState<Record<string, string>>(() =>
    Object.fromEntries(courses.map(({ course, term }) => [course.courseId, term])),
  );
  const [scoreById, setScoreById] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      courses.map(({ course }) => [
        course.courseId,
        course.targetScore != null ? course.targetScore.toFixed(1) : '',
      ]),
    ),
  );
  const [activeTabId, setActiveTabId] = useState<string>(ALL_TAB);

  const anyCourseScoreInvalid = useMemo(
    () => courses.some(({ course }) => parseScoreInput(scoreById[course.courseId]).invalid),
    [courses, scoreById],
  );

  const termOptions = useMemo(() => buildTermOptions(base), [base]);
  const termOrder = useMemo(() => new Map(termOptions.map((t, i) => [t, i])), [termOptions]);

  const grouped = useMemo(() => {
    const map = new Map<string, RoadmapCourse[]>();
    for (const { course } of courses) {
      const term = termById[course.courseId];
      map.set(term, [...(map.get(term) ?? []), course]);
    }
    return [...map.entries()].sort((a, b) => (termOrder.get(a[0]) ?? 0) - (termOrder.get(b[0]) ?? 0));
  }, [courses, termById, termOrder]);

  const { termTabs, termLabels } = useMemo(() => buildCustomTermTabs(grouped), [grouped]);

  const effectiveTabId = activeTabId !== ALL_TAB && !grouped.some(([t]) => t === activeTabId) ? ALL_TAB : activeTabId;
  const visibleTerms = effectiveTabId === ALL_TAB ? grouped : grouped.filter(([t]) => t === effectiveTabId);

  const projectedGpa = useMemo(
    () => computeProjectedGpa(grouped, scoreById, progress, base.goalCheck?.currentGpa ?? null),
    [grouped, scoreById, progress, base.goalCheck?.currentGpa],
  );
  const effectiveTargetGpa = projectedGpa ?? base.goalCheck?.targetGpa ?? null;

  useEffect(() => {
    onPreviewChange?.(buildCustomPreview(base, grouped, effectiveTargetGpa, scoreById, progress));
  }, [base, grouped, effectiveTargetGpa, scoreById, progress, onPreviewChange]);

  const termOfCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const { course } of courses) map.set(course.courseCode.toUpperCase(), termById[course.courseId]);
    return map;
  }, [courses, termById]);

  const scoresChanged = courses.some(({ course }) => {
    const orig = course.targetScore != null ? Math.round(course.targetScore * 10) / 10 : null;
    return parseScoreInput(scoreById[course.courseId]).value !== orig;
  });
  const changed = scoresChanged || courses.some(({ course, term }) => termById[course.courseId] !== term);

  const handleSave = () => {
    if (anyCourseScoreInvalid) return;
    const courseTargetScores: Record<string, number> = {};
    for (const { course } of courses) {
      const { value, invalid } = parseScoreInput(scoreById[course.courseId]);
      if (!invalid && value != null) courseTargetScores[course.courseId] = value;
    }
    onSave(
      grouped.map(([semesterCode, list]) => ({ semesterCode, courseIds: list.map((c) => c.courseId) })),
      effectiveTargetGpa,
      courseTargetScores,
    );
  };

  return (
    <>
      <div className="shrink-0 space-y-2 border-b border-line-soft px-4 py-2.5">
        <CurriculumTermBar
          termTabs={termTabs}
          activeTabId={effectiveTabId}
          isSearching={false}
          draggingCourse={null}
          dragOverSem={null}
          regularBlocks={[]}
          allTabId={ALL_TAB}
          windowed={{ labels: termLabels }}
          topLeftSlot={leading}
          topRightSlot={
            projectedGpa != null ? (
              <span className="inline-flex h-9 items-center rounded-md border border-line bg-surface-page px-2.5 text-xs font-medium tabular-nums text-ink-secondary">
                Projected GPA: <strong className="ml-1 font-mono text-ink-primary">{projectedGpa.toFixed(2)}</strong>
              </span>
            ) : undefined
          }
          validatePlacement={NOOP_VALIDATE}
          onSelectTab={setActiveTabId}
          onSetDragOverSem={() => undefined}
          onDropToTerm={() => undefined}
        />
        {anyCourseScoreInvalid && (
          <p className="text-[11px] font-medium text-red-600">
            Enter valid course GPA values between 0.0 and 10.0.
          </p>
        )}
      </div>

      <div className={cn(studentPaneScrollClass, 'space-y-6 bg-surface-page px-4 pb-4')}>
        {visibleTerms.map(([term, list]) => (
          <CustomRoadmapTermSection
            key={term}
            term={term}
            courses={list}
            termOptions={termOptions}
            termOrder={termOrder}
            termOfCode={termOfCode}
            scoreById={scoreById}
            onMoveCourse={(courseId, nextCode) => setTermById((prev) => ({ ...prev, [courseId]: nextCode }))}
            onScoreChange={(courseId, value) => setScoreById((prev) => ({ ...prev, [courseId]: value }))}
          />
        ))}
        <p className={cn(studentEyebrowClass, 'pt-1')}>
          Editing {basedOn === 'AI' ? 'AI' : basedOn === 'CUSTOM' ? 'custom' : 'system'} version · Terms over{' '}
          {SOFT_CREDIT_LIMIT} credits are highlighted
        </p>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line-soft bg-white px-4 py-3">
        <button type="button" onClick={onCancel} disabled={isSaving} className={studentSecondaryButtonClass}>
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving || anyCourseScoreInvalid}
          className={studentPrimaryButtonClass}
        >
          {isSaving ? 'Saving…' : changed ? 'Save & use custom roadmap' : 'Save as custom roadmap'}
        </button>
      </div>
    </>
  );
}
