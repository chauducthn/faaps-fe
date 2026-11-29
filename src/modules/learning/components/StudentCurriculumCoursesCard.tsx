import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { GraduationCap } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { CurriculumCardHeader } from './curriculum/CurriculumCardHeader';
import { CurriculumCourseDetailPanel } from './curriculum/CurriculumCourseDetailPanel';
import { CurriculumCoursePoolPanel } from './curriculum/CurriculumCoursePoolPanel';
import { CurriculumCourseTable } from './curriculum/CurriculumCourseTable';
import { CourseMoveMenu, type MoveTarget } from './curriculum/CourseMoveMenu';
import { StatusFilterMenu, type StatusFilter } from './curriculum/CurriculumTableToolbar';
import { CurriculumTermSummary } from './curriculum/CurriculumTermSummary';
import { CurriculumGpaTrend } from './curriculum/CurriculumGpaTrend';
import { CurriculumTermScores } from './curriculum/CurriculumTermScores';
import { TermHeaderBar } from './curriculum/TermHeaderBar';
import { isCourseDraggable } from './curriculum/curriculumBlockRules';
import { classifyStatus, type TermTab } from './curriculum/curriculumCourseHelpers';
import { CurriculumTermBar } from './curriculum/CurriculumTermBar';
import type { EffectiveCurriculumCourse } from './curriculum/curriculumBlockRules';
import { DRAFT_SEM, DRAFT_TAB_ID } from './curriculum/curriculumDraftHelpers';
import { ALL_TAB_ID, useCurriculumWorkspaceData } from './curriculum/useCurriculumWorkspaceData';
import { cn } from '@/shared/lib/utils';
import { useOpenProfile } from '@/shared/components/layout/portal/profileDrawerContext';
import { studentPrimaryButtonClass, studentSegmentClass, studentSegmentListClass } from '@/shared/components/learning/studentStyles';

export function StudentCurriculumCoursesCard({
  topRightSlot,
  rightPanelMode = 'info',
  onSwitchRightPanel,
}: {
  topRightSlot?: ReactNode;
  /** The right column: the selected course's detail, or the course pool for planning. */
  rightPanelMode?: 'info' | 'pool';
  onSwitchRightPanel?: (mode: 'info' | 'pool') => void;
} = {}) {
  const d = useCurriculumWorkspaceData(rightPanelMode);
  const openProfile = useOpenProfile();
  const [draggingCourse, setDraggingCourse] = useState<EffectiveCurriculumCourse | null>(null);
  const [dragOverSem, setDragOverSem] = useState<number | null>(null);

  const handleNavigateCourse = (code: string) => {
    const tabMatch = d.termTabs.find((t) => t.courses.some((c) => c.code.toUpperCase() === code.toUpperCase()));
    const match = d.allCourses.find((c) => c.code.toUpperCase() === code.toUpperCase());
    if (match && tabMatch) {
      d.setActiveTabId(tabMatch.id);
      d.setSearch('');
      d.setSelectedCode(match.code);
    } else toast.info(`${code} is not in your active curriculum list.`);
  };

  const handleDropToSemesterTab = (targetSem: number) => {
    setDragOverSem(null);
    if (!draggingCourse || targetSem === 0) return;
    if (d.schedule.scheduleToTerm(draggingCourse, targetSem)) {
      d.setActiveTabId(
        targetSem === DRAFT_SEM
          ? DRAFT_TAB_ID
          : d.viewMode === 'journey'
            ? `plan-sem-${targetSem}`
            : targetSem < 0
              ? `prep-${-targetSem}`
              : `sem-${targetSem}`,
      );
      d.setSelectedCode(draggingCourse.code);
    }
    setDraggingCourse(null);
  };

  const isLoading = d.curriculum.isLoading || d.coursesQuery.isLoading;
  const noCurriculum = !isLoading && (!d.curriculum.data || (d.coursesQuery.isError && d.allCourses.length === 0));
  const allowDrag = d.viewMode === 'journey' && (d.currentTab?.sem ?? 0) !== 0;

  // Status filter for the table; its chips sit in the row under the header.
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const statusCounts = useMemo(() => {
    const c: Record<StatusFilter, number> = { ALL: 0, PASSED: 0, IN_PROGRESS: 0, FAILED: 0, NOT_TAKEN: 0 };
    for (const course of d.visibleCourses) {
      c.ALL += 1;
      c[classifyStatus(d.transcriptByCode.get(course.code.trim().toUpperCase()))] += 1;
    }
    return c;
  }, [d.visibleCourses, d.transcriptByCode]);
  // A filter with nothing to show in this term falls back to All.
  useEffect(() => {
    if (statusFilter !== 'ALL' && statusCounts[statusFilter] === 0) setStatusFilter('ALL');
  }, [statusFilter, statusCounts]);

  /** A term still being planned: Draft and plan terms in My Journey, semesters ahead in Curriculum. */
  const isPlanningTerm = (tab: TermTab | null | undefined) =>
    !!tab &&
    (tab.sem === DRAFT_SEM ||
      (d.viewMode === 'journey' ? !tab.id.startsWith('real-') : tab.sem > d.effectiveCurrentSem));

  /** The side column's switch; it sits at the end of the term strip row, above the column it switches. */
  const sidePanelSwitch = (
    <div className={studentSegmentListClass} role="tablist" aria-label="Side panel">
      {(
        [
          { mode: 'info', label: 'Course detail' },
          { mode: 'pool', label: 'Course pool' },
        ] as const
      ).map(({ mode, label }) => (
        <button
          key={mode}
          type="button"
          role="tab"
          aria-selected={rightPanelMode === mode}
          onClick={() => onSwitchRightPanel?.(mode)}
          className={studentSegmentClass(rightPanelMode === mode)}
        >
          {label}
        </button>
      ))}
    </div>
  );

  /** Picking up a course opens the Course pool, so it is there to drop the course into. */
  const startDrag = (course: EffectiveCurriculumCourse) => {
    setDraggingCourse(course);
    if (rightPanelMode !== 'pool') onSwitchRightPanel?.('pool');
  };

  const selectedKey = d.selectedCourse
    ? `${d.selectedCourse.semesterNumber}-${d.selectedCourse.code}-${d.selectedCourse.courseId}`
    : null;
  const selectCourse = (c: EffectiveCurriculumCourse) => {
    d.setSelectedCode(c.code);
    onSwitchRightPanel?.('info');
  };

  /** Terms a course can be moved to (My Journey), each checked with the same rules as drag and drop. */
  const moveTargets = (course: EffectiveCurriculumCourse): MoveTarget[] =>
    d.termTabs
      .filter((t) => t.sem > 0)
      .map((t) => {
        const checks = d.schedule.regularBlocks.map((b) => d.schedule.validatePlacement(course, t.sem, b));
        const ok = checks.find((c) => c.eligible);
        return {
          sem: t.sem,
          label: t.label,
          eligible: !!ok,
          reason: ok ? undefined : checks[0]?.reason,
          current: t.courses.some((c) => c.code === course.code),
        };
      });
  const renderMoveMenu = (course: EffectiveCurriculumCourse) => {
    if (d.viewMode !== 'journey' || !isCourseDraggable(course)) return null;
    const status = classifyStatus(d.transcriptByCode.get(course.code.trim().toUpperCase()));
    if (status === 'PASSED' || status === 'IN_PROGRESS') return null;
    return (
      <CourseMoveMenu
        courseCode={course.code}
        getTargets={() => moveTargets(course)}
        onMove={(sem) => d.schedule.scheduleToTerm(course, sem)}
        onMoveToPool={() => d.schedule.moveToPool(course)}
      />
    );
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-3">
      <CurriculumTermBar
        termTabs={d.termTabs}
        activeTabId={d.currentTab?.id}
        isSearching={d.isSearching}
        draggingCourse={d.viewMode === 'journey' ? draggingCourse : null}
        dragOverSem={d.viewMode === 'journey' ? dragOverSem : null}
        regularBlocks={d.schedule.regularBlocks}
        failedByTabId={d.failedByTabId}
        allTabId={ALL_TAB_ID}
        windowed={{ nowTabId: d.nowTabId, labels: d.termTimeLabels }}
        placementCount={d.schedule.placements.length}
        isSaving={d.schedule.isSaving}
        onResetAll={d.schedule.resetAll}
        draftCount={d.schedule.draftCourses.length}
        draftPlacementCount={d.schedule.placements.filter((p) => p.semesterNumber === DRAFT_SEM).length}
        currentSem={d.effectiveCurrentSem}
        onLoadDefaultDraft={d.schedule.loadDefaultDraft}
        onClearDraft={d.schedule.clearDraft}
        topLeftSlot={
          !isLoading && !noCurriculum ? (
            <div className={studentSegmentListClass} role="group" aria-label="Curriculum view">
              <button
                type="button"
                onClick={() => {
                  d.setViewMode('curriculum');
                  d.setActiveTabId(null);
                  if (rightPanelMode === 'pool') onSwitchRightPanel?.('info');
                }}
                className={studentSegmentClass(d.viewMode === 'curriculum')}
              >
                Curriculum
              </button>
              <button
                type="button"
                onClick={() => {
                  d.setViewMode('journey');
                  d.setActiveTabId(null);
                }}
                className={studentSegmentClass(d.viewMode === 'journey')}
              >
                My Journey
              </button>
            </div>
          ) : undefined
        }
        topRightSlot={
          <>
            {sidePanelSwitch}
            {topRightSlot}
          </>
        }
        validatePlacement={d.schedule.validatePlacement}
        onSelectTab={(id) => {
          d.setSearch('');
          d.setActiveTabId(id);
          // A new term starts on its summary, not on a course from the previous one.
          d.setSelectedCode(null);
        }}
        onSetDragOverSem={setDragOverSem}
        onDropToTerm={handleDropToSemesterTab}
      />

      <div className="grid min-h-0 flex-1 w-full gap-4 lg:grid-cols-12">
        <section className="flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs lg:col-span-8 lg:h-full lg:min-h-0">
          <CurriculumCardHeader
            curriculumName={d.curriculum.data?.name}
            showControls={!isLoading && !noCurriculum}
            search={d.search}
            onSearchChange={d.setSearch}
            filterSlot={
              <StatusFilterMenu counts={statusCounts} statusFilter={statusFilter} onStatusFilterChange={setStatusFilter} />
            }
          />

          {isLoading ? (
            <div className="space-y-2 p-5" aria-label="Loading curriculum courses">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="h-11 w-full animate-pulse rounded-md bg-line-soft" />
              ))}
            </div>
          ) : noCurriculum ? (
            <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <span className="flex size-11 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
                <GraduationCap className="size-5" aria-hidden />
              </span>
              <p className="text-sm font-semibold tracking-tight text-ink-primary">No curriculum assigned yet</p>
              <button type="button" onClick={openProfile} className={studentPrimaryButtonClass}>
                Go to My Profile
              </button>
            </div>
          ) : (
            <>
              {d.isSearching && (
                <div className="flex shrink-0 items-center justify-between border-b border-line-soft bg-surface-page px-5 py-2 text-xs text-ink-muted">
                  <span>
                    Found <strong className="font-semibold tabular-nums text-ink-primary">{d.visibleCourses.length}</strong>{' '}
                    {d.visibleCourses.length === 1 ? 'course' : 'courses'} matching "{d.search.trim()}"
                  </span>
                  <button
                    type="button"
                    onClick={() => d.setSearch('')}
                    className="font-semibold text-brand-ink transition-colors hover:underline"
                  >
                    Clear search
                  </button>
                </div>
              )}
              {/* A sunken body, so the course cards stand out as cards. */}
              <div
                className={cn(
                  'min-h-0 flex-1 overflow-y-auto bg-surface-page',
                  d.isAllTerms && !d.isSearching ? 'px-4 pb-4' : 'p-4',
                )}
              >
                {d.isAllTerms && !d.isSearching ? (
                  <div className="space-y-6">
                    {d.allTermSections.map(({ tab, sections }) => (
                      <section key={tab.id} aria-label={tab.label}>
                        {/* Sticky term bar while its courses scroll under it; the page's strongest divider. */}
                        <div className="sticky top-0 z-10 -mx-4 mb-4 bg-surface-page px-4 pt-3 pb-1">
                          <TermHeaderBar
                            label={tab.label}
                            passed={tab.passed}
                            total={tab.courses.length}
                            credits={tab.credits}
                            failed={d.failedByTabId.get(tab.id) ?? 0}
                            studying={
                              tab.courses.filter(
                                (c) => classifyStatus(d.transcriptByCode.get(c.code.trim().toUpperCase())) === 'IN_PROGRESS',
                              ).length
                            }
                          />
                        </div>
                        <CurriculumCourseTable
                          courses={tab.courses}
                          sections={sections}
                          activeSem={tab.sem}
                          selectedKey={selectedKey}
                          transcriptByCode={d.transcriptByCode}
                          attemptHistoryByCode={d.attemptHistoryByCode}
                          showSemester={false}
                          allowDrag={false}
                          statusFilter={statusFilter}
                          planning={isPlanningTerm(tab)}
                          flatBlocks
                          draftBaseSem={tab.sem === DRAFT_SEM ? d.effectiveCurrentSem : undefined}
                          draggingCourse={null}
                          validatePlacement={d.schedule.validatePlacement}
                          onSelect={selectCourse}
                          onDragStartCourse={() => undefined}
                          onDragEndCourse={() => undefined}
                          onDropToBlock={() => undefined}
                          renderMoveMenu={renderMoveMenu}
                        />
                      </section>
                    ))}
                  </div>
                ) : d.currentTab?.sem === DRAFT_SEM && !d.isSearching && d.visibleCourses.length === 0 && !draggingCourse ? (
                  // An empty Draft: a short note in the middle of the table. Load Sem N is in the ↺ menu. While a
                  // course is being dragged the blocks come back instead, as the places to drop it.
                  <div className="flex h-full min-h-[16rem] flex-col items-center justify-center gap-1.5 px-6 text-center">
                    <p className="text-sm font-semibold text-ink-primary">The Draft is empty</p>
                    <p className="max-w-sm text-xs text-ink-muted">
                      Start from Sem {d.effectiveCurrentSem}&apos;s courses, or add courses from the Course pool.
                    </p>
                  </div>
                ) : (
                <CurriculumCourseTable
                  courses={d.visibleCourses}
                  sections={d.blockSections}
                  activeSem={d.currentTab?.sem ?? 1}
                  selectedKey={selectedKey}
                  transcriptByCode={d.transcriptByCode}
                  attemptHistoryByCode={d.attemptHistoryByCode}
                  showSemester={d.isSearching}
                  allowDrag={allowDrag}
                  draggingCourse={draggingCourse}
                  validatePlacement={d.schedule.validatePlacement}
                  onSelect={selectCourse}
                  onDragStartCourse={startDrag}
                  onDragEndCourse={() => {
                    setDraggingCourse(null);
                    setDragOverSem(null);
                  }}
                  onDropToBlock={(course, block) => {
                    if (allowDrag && d.currentTab && d.currentTab.sem !== 0) d.schedule.scheduleCourse(course, d.currentTab.sem, block);
                    setDraggingCourse(null);
                  }}
                  onRemoveFromDraft={d.currentTab?.sem === DRAFT_SEM ? d.schedule.removeFromDraft : undefined}
                  renderMoveMenu={renderMoveMenu}
                  statusFilter={statusFilter}
                  planning={!d.isSearching && isPlanningTerm(d.currentTab)}
                  flatBlocks
                  draftBaseSem={d.currentTab?.sem === DRAFT_SEM ? d.effectiveCurrentSem : undefined}
                />
                )}
              </div>
            </>
          )}
        </section>

        <div className="lg:col-span-4 lg:h-full lg:min-h-0">
          <div className="lg:h-full">
          {rightPanelMode === 'pool' ? (
            <CurriculumCoursePoolPanel
              allCourses={d.allCourses}
              poolCourseCodes={d.poolCourseCodes}
              transcriptByCode={d.transcriptByCode}
              currentSem={d.effectiveCurrentSem}
              draftLabel={d.schedule.draftTab.label}
              isSaving={d.schedule.isSaving}
              draggingCourse={draggingCourse}
              onSelectInspect={(c) => {
                d.setSelectedCode(c.code);
                onSwitchRightPanel?.('info');
              }}
              onAddToDraft={(c) => {
                if (d.schedule.scheduleToTerm(c, DRAFT_SEM)) {
                  d.setViewMode('journey');
                  d.setActiveTabId(DRAFT_TAB_ID);
                }
              }}
              onDropToPool={(c) => {
                d.schedule.moveToPool(c);
                setDraggingCourse(null);
                setDragOverSem(null);
              }}
              onDragStartCourse={setDraggingCourse}
              onDragEndCourse={() => {
                setDraggingCourse(null);
                setDragOverSem(null);
              }}
            />
          ) : !d.selectedCourse ? (
            <CurriculumTermSummary
              title={d.isAllTerms ? 'All terms' : d.currentTab ? `${d.currentTab.label} overview` : 'Overview'}
              courses={d.isAllTerms ? d.visibleCourses : d.currentTab?.courses ?? []}
              transcriptByCode={d.transcriptByCode}
              maxCredits={d.isAllTerms || !d.currentTab || d.currentTab.sem <= 0 ? undefined : d.maxCreditsLimit}
              maxCourses={d.isAllTerms || !d.currentTab || d.currentTab.sem <= 0 ? undefined : d.maxCoursesLimit}
              onSelectCourse={selectCourse}
              trend={
                d.isAllTerms || !d.currentTab ? (
                  <CurriculumGpaTrend
                    courses={d.allCourses}
                    transcriptByCode={d.transcriptByCode}
                    semesters={d.progressSemesters}
                    axis={d.viewMode === 'journey' ? 'term' : 'semester'}
                  />
                ) : (
                  <CurriculumTermScores
                    courses={d.currentTab.courses}
                    transcriptByCode={d.transcriptByCode}
                    attemptsByCode={d.attemptHistoryByCode}
                    termCode={d.currentTab.id.startsWith('real-') ? d.currentTab.id.slice('real-'.length) : undefined}
                    onSelectCourse={selectCourse}
                  />
                )
              }
            />
          ) : (
            <CurriculumCourseDetailPanel
              selected={d.selectedCourse}
              termLabel={d.selectedTermLabel}
              detail={d.adaptedDetail}
              curriculumCodes={d.curriculumCodes}
              transcriptRow={
                d.selectedCourse ? d.transcriptByCode.get(d.selectedCourse.code.trim().toUpperCase()) : undefined
              }
              attemptHistory={
                d.selectedCourse ? d.attemptHistoryByCode.get(d.selectedCourse.code.trim().toUpperCase()) : undefined
              }
              isLoading={d.detailQuery.isLoading || d.detailQuery.isFetching}
              onNavigate={handleNavigateCourse}
            />
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
