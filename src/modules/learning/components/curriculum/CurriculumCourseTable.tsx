import { useMemo, useState, type ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { BlockSection, PlannedCourseRow } from './curriculumBlockPlanner';
import type { EffectiveCurriculumCourse, EligibilityResult, RegularBlockMeta } from './curriculumBlockRules';
import { CurriculumBlockSection } from './CurriculumBlockSection';
import { CurriculumCourseCard } from './CurriculumCourseCard';
import { classifyStatus, type AttemptSummary, type CourseStatusKind } from './curriculumCourseHelpers';

interface CurriculumCourseTableProps {
  courses: EffectiveCurriculumCourse[];
  sections?: BlockSection[];
  activeSem: number;
  selectedKey?: string | null;
  transcriptByCode: Map<string, TranscriptRow>;
  attemptHistoryByCode: Map<string, AttemptSummary>;
  showSemester: boolean;
  allowDrag?: boolean;
  draggingCourse: EffectiveCurriculumCourse | null;
  validatePlacement: (course: EffectiveCurriculumCourse, targetSem: number, block: RegularBlockMeta) => EligibilityResult;
  onSelect: (course: EffectiveCurriculumCourse) => void;
  onDragStartCourse: (course: EffectiveCurriculumCourse) => void;
  onDragEndCourse: () => void;
  onDropToBlock: (course: EffectiveCurriculumCourse, block: RegularBlockMeta) => void;
  onRemoveFromDraft?: (course: EffectiveCurriculumCourse) => void;
  /** Extra content under each card. */
  renderNote?: (course: EffectiveCurriculumCourse) => ReactNode;
  /** "Move to…" control for a card, or nothing when the course cannot be planned. */
  renderMoveMenu?: (course: EffectiveCurriculumCourse) => ReactNode;
  /** Hide the status chips (the All terms view shows many tables in a row). */
  hideFilters?: boolean;
  /** Status filter owned by the page (its chips live in the page header); the table then shows no chips. */
  statusFilter?: 'ALL' | CourseStatusKind;
  /** A term still being planned: capacity in block headers, no "Not taken" on cards. */
  planning?: boolean;
  /** The Draft's own semester, so cards only say "From Sem N" for courses from another one. */
  draftBaseSem?: number;
  /** Blocks without a box: a title line over the cards, a thin rule between blocks. */
  flatBlocks?: boolean;
}

export function CurriculumCourseTable({
  courses,
  sections,
  activeSem,
  selectedKey,
  transcriptByCode,
  attemptHistoryByCode,
  showSemester,
  allowDrag = true,
  draggingCourse,
  validatePlacement,
  onSelect,
  onDragStartCourse,
  onDragEndCourse,
  onDropToBlock,
  onRemoveFromDraft,
  renderNote,
  renderMoveMenu,
  hideFilters = false,
  statusFilter: controlledFilter,
  planning = false,
  draftBaseSem,
  flatBlocks = false,
}: CurriculumCourseTableProps) {
  const [ownFilter, setStatusFilter] = useState<'ALL' | CourseStatusKind>('ALL');
  const statusFilter = controlledFilter ?? ownFilter;
  const showChips = !hideFilters && controlledFilter === undefined;
  const [expandedEmpty, setExpandedEmpty] = useState<Set<string>>(new Set());
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const toggleEmptyBlock = (id: string) => {
    setExpandedEmpty((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const counts = useMemo(() => {
    const c = { ALL: courses.length, PASSED: 0, IN_PROGRESS: 0, FAILED: 0, NOT_TAKEN: 0 };
    for (const course of courses) c[classifyStatus(transcriptByCode.get(course.code.trim().toUpperCase()))] += 1;
    return c;
  }, [courses, transcriptByCode]);

  const matchesFilter = (course: EffectiveCurriculumCourse) =>
    statusFilter === 'ALL' || classifyStatus(transcriptByCode.get(course.code.trim().toUpperCase())) === statusFilter;
  if (courses.length === 0 && (!sections || sections.length === 0)) {
    return <p className="py-12 text-center text-sm text-ink-muted">No courses found.</p>;
  }

  const renderCard = (item: PlannedCourseRow) => {
    const upper = item.course.code.trim().toUpperCase();
    const cardKey = `${item.course.semesterNumber}-${item.course.code}-${item.course.courseId}`;
    return (
      <CurriculumCourseCard
        key={cardKey}
        item={item}
        row={transcriptByCode.get(upper)}
        history={attemptHistoryByCode.get(upper)}
        isSelected={selectedKey === cardKey}
        isDragging={draggingCourse?.code === item.course.code}
        showSemester={showSemester}
        allowDrag={allowDrag}
        onSelect={onSelect}
        onDragStart={onDragStartCourse}
        onDragEnd={() => {
          setDragOverId(null);
          onDragEndCourse();
        }}
        onRemoveFromDraft={onRemoveFromDraft}
        note={renderNote?.(item.course)}
        moveMenu={renderMoveMenu?.(item.course)}
        planning={planning}
        draftBaseSem={draftBaseSem}
      />
    );
  };

  const useGrouped = !showSemester && sections && sections.length > 0;
  const flatRows: PlannedCourseRow[] = courses.filter(matchesFilter).map((c) => {
    const isPrep = c.semesterNumber <= 0 && /^(PEN|TRS|LUK)\d+/i.test(c.code);
    return {
      course: c,
      blockCode: c.placement?.blockCode ?? (isPrep ? 'PREP_PART' : 'BLOCK_10W'),
      blockLabel: isPrep ? 'Prep Part' : 'Block 10W',
      durationLabel: isPrep ? '7w' : '10w',
      blockTone: isPrep ? 'prep' : 'main',
    };
  });

  const allChips: { key: 'ALL' | CourseStatusKind; label: string; count: number }[] = [
    { key: 'ALL', label: 'All', count: counts.ALL },
    { key: 'PASSED', label: 'Passed', count: counts.PASSED },
    { key: 'IN_PROGRESS', label: 'Studying', count: counts.IN_PROGRESS },
    { key: 'FAILED', label: 'Failed', count: counts.FAILED },
    { key: 'NOT_TAKEN', label: 'Remaining', count: counts.NOT_TAKEN },
  ];
  const filterChips = allChips.filter((f) => f.key === 'ALL' || f.count > 0);

  return (
    <div className="space-y-4">
      {showChips && filterChips.length > 2 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {filterChips.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              className={cn(
                'inline-flex h-7 items-center gap-1 rounded-sm px-2.5 text-[11px] font-medium transition-colors',
                statusFilter === f.key
                  ? 'bg-brand text-white'
                  : 'bg-surface-page text-ink-muted ring-1 ring-inset ring-line hover:bg-surface-hover hover:text-ink-primary',
              )}
            >
              <span>{f.label}</span>
              <span className="tabular-nums opacity-80">{f.count}</span>
            </button>
          ))}
        </div>
      )}

      {useGrouped ? (
        <div className="space-y-4">
          {sections.map((sec) => {
            const visible = sec.rows.filter((r) => matchesFilter(r.course));
            const eligibility = draggingCourse && sec.droppable && sec.blockMeta
              ? validatePlacement(draggingCourse, activeSem, sec.blockMeta)
              : null;
            return (
              <CurriculumBlockSection
                key={sec.id}
                sec={sec}
                visible={visible}
                statusFilter={statusFilter}
                isExpandedEmpty={expandedEmpty.has(sec.id)}
                isOver={dragOverId === sec.id}
                allowDrag={allowDrag}
                draggingCourse={allowDrag ? draggingCourse : null}
                eligibility={eligibility}
                transcriptByCode={transcriptByCode}
                renderCard={renderCard}
                onToggleEmpty={toggleEmptyBlock}
                onSetDragOver={setDragOverId}
                onDropToBlock={onDropToBlock}
                planning={planning}
                flat={flatBlocks}
              />
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{flatRows.map(renderCard)}</div>
      )}
    </div>
  );
}
