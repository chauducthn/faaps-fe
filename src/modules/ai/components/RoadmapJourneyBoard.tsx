// src/modules/ai/components/RoadmapJourneyBoard.tsx
// The Study Journey board. It shows the same semester / term tabs and the same course cards, in the same
// order, as the student's Curriculum page (it reads the same data, placements included), and adds what the
// roadmap knows to every card: a review of finished courses and how to study the ones still to take. Clicking a
// card opens that course in the Course Learning Plan, which shows the full review, materials, details and tasks.

import { useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { cn } from '@/shared/lib/utils';
import {
  studentPaneScrollClass,
  studentSegmentClass,
  studentSegmentListClass,
} from '@/shared/components/learning/studentStyles';
import { CurriculumCourseTable } from '../../learning/components/curriculum/CurriculumCourseTable';
import { CurriculumTermBar } from '../../learning/components/curriculum/CurriculumTermBar';
import { TermHeaderBar } from '../../learning/components/curriculum/TermHeaderBar';
import type { EffectiveCurriculumCourse } from '../../learning/components/curriculum/curriculumBlockRules';
import { classifyStatus } from '../../learning/components/curriculum/curriculumCourseHelpers';
import { ALL_TAB_ID, useCurriculumWorkspaceData } from '../../learning/components/curriculum/useCurriculumWorkspaceData';
import type { StudyRoadmap } from '../types/ai-student';
import { buildGuides, CourseGuide, guideFor, up } from './courseGuide';

function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
      {label}
      <strong className={cn('font-semibold tabular-nums text-ink-primary', tone)}>{value}</strong>
    </span>
  );
}

interface BoardProps {
  roadmap: StudyRoadmap;
  /** Controls placed before the Sem / term switch (the version tabs). */
  leading?: ReactNode;
  /** Controls placed at the end of the tab row (use toggle, customize). */
  trailing?: ReactNode;
  /** Shown above the cards, scrolling with them. The Study Journey page shows its plan stats outside instead. */
  overview?: ReactNode;
}

export function RoadmapJourneyBoard({ roadmap, leading, trailing, overview }: BoardProps) {
  const d = useCurriculumWorkspaceData('info');
  const guides = useMemo(() => buildGuides(roadmap), [roadmap]);
  const navigateTo = useNavigate();

  const guideOf = (c: EffectiveCurriculumCourse) => {
    const row = d.transcriptByCode.get(up(c.code));
    return guideFor(c, row?.courseCode, classifyStatus(row), guides);
  };

  /** One term at a glance: what is done, how it went, and the target the roadmap sets for what is left. */
  const summarize = (courses: EffectiveCurriculumCourse[]) => {
    const s = { passed: 0, studying: 0, failed: 0 };
    let gp = 0;
    let gc = 0;
    let tp = 0;
    let tc = 0;
    for (const c of courses) {
      const row = d.transcriptByCode.get(up(c.code));
      const kind = classifyStatus(row);
      if (kind === 'PASSED') s.passed += 1;
      else if (kind === 'IN_PROGRESS') s.studying += 1;
      else if (kind === 'FAILED') s.failed += 1;
      if ((kind === 'PASSED' || kind === 'FAILED') && row?.finalScore != null && c.credits > 0) {
        gp += row.finalScore * c.credits;
        gc += c.credits;
      }
      const g = guideFor(c, row?.courseCode, kind, guides);
      const target =
        g?.kind === 'now' || g?.kind === 'planned' ? g.target : g?.kind === 'finished' ? g.retake?.course.targetScore : null;
      if (target != null && c.credits > 0) {
        tp += target * c.credits;
        tc += c.credits;
      }
    }
    return { ...s, gpa: gc > 0 ? gp / gc : null, target: tc > 0 ? tp / tc : null };
  };

  /** The term header, the same bar as the Curriculum page, with the term GPA and the roadmap's aim. */
  const termHeader = (label: string, courses: EffectiveCurriculumCourse[], credits: number) => {
    const t = summarize(courses);
    return (
      <TermHeaderBar
        label={label}
        passed={t.passed}
        total={courses.length}
        credits={credits}
        failed={t.failed}
        studying={t.studying}
        extra={
          (t.gpa != null || t.target != null) && (
            <span className="hidden items-center gap-3 text-[11px] text-ink-muted md:inline-flex">
              {t.gpa != null && <Stat label="GPA" value={t.gpa.toFixed(2)} />}
              {t.target != null && <Stat label="Aim" value={`≥ ${t.target.toFixed(2)}`} tone="text-brand-ink" />}
            </span>
          )
        }
      />
    );
  };

  const renderNote = (c: EffectiveCurriculumCourse) => {
    const g = guideOf(c);
    return g ? (
      <div className="border-t border-line-soft pt-2">
        <CourseGuide guide={g} />
      </div>
    ) : null;
  };

  const isLoading = d.curriculum.isLoading || d.coursesQuery.isLoading;

  /** A course card opens that course in the Course Learning Plan. */
  const openCourse = (code: string) => navigateTo(`/student/learning-plan?course=${encodeURIComponent(code)}`);

  const viewToggle = (
    <div className={studentSegmentListClass} role="group" aria-label="Journey view">
      <button
        type="button"
        onClick={() => {
          d.setViewMode('curriculum');
          d.setActiveTabId(null);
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
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-testid="roadmap-journey-board">
      {/* One fixed row: version switch, Sem / term view, the term tabs and the version controls. */}
      <div className="shrink-0 border-b border-line-soft px-4 py-2.5">
        {isLoading ? (
          <div className="flex flex-wrap items-center gap-3">
            {leading}
            <div className="h-9 min-w-[260px] flex-1 animate-pulse rounded-lg bg-surface-page" />
            {trailing}
          </div>
        ) : (
          <CurriculumTermBar
            termTabs={d.termTabs}
            activeTabId={d.currentTab?.id}
            isSearching={false}
            draggingCourse={null}
            dragOverSem={null}
            regularBlocks={d.schedule.regularBlocks}
            failedByTabId={d.failedByTabId}
            allTabId={ALL_TAB_ID}
            windowed={{ nowTabId: d.nowTabId, labels: d.termTimeLabels }}
            placementCount={0}
            isSaving={false}
            topLeftSlot={
              <div className="flex items-center gap-2">
                {leading}
                {viewToggle}
              </div>
            }
            topRightSlot={trailing}
            validatePlacement={d.schedule.validatePlacement}
            onSelectTab={(id) => d.setActiveTabId(id)}
            onSetDragOverSem={() => undefined}
            onDropToTerm={() => undefined}
            onResetAll={() => undefined}
          />
        )}
      </div>

      {/* A sunken body, as on the Curriculum page, so the course cards stand out. */}
      <div className={cn(studentPaneScrollClass, 'bg-surface-page px-4 pb-4')}>
        {overview}

        {isLoading ? (
          <div className="mt-3 space-y-2" aria-label="Loading journey">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-lg bg-white" />
            ))}
          </div>
        ) : d.isAllTerms ? (
          <div className="space-y-6">
            {d.allTermSections.map(({ tab, sections }) => (
              <section key={tab.id} aria-label={tab.label}>
                <div className="sticky top-0 z-10 -mx-4 mb-4 bg-surface-page px-4 pt-3 pb-1">
                  {termHeader(tab.label, tab.courses, tab.credits)}
                </div>
                <CurriculumCourseTable
                  courses={tab.courses}
                  sections={sections}
                  activeSem={tab.sem}
                  selectedKey={null}
                  transcriptByCode={d.transcriptByCode}
                  attemptHistoryByCode={d.attemptHistoryByCode}
                  showSemester={false}
                  allowDrag={false}
                  flatBlocks
                  draggingCourse={null}
                  validatePlacement={d.schedule.validatePlacement}
                  onSelect={(c) => openCourse(c.code)}
                  onDragStartCourse={() => undefined}
                  onDragEndCourse={() => undefined}
                  onDropToBlock={() => undefined}
                  renderNote={renderNote}
                />
              </section>
            ))}
          </div>
        ) : (
          <>
            {d.currentTab && (
              // The open term, pinned while its cards scroll.
              <div className="sticky top-0 z-10 -mx-4 mb-4 bg-surface-page px-4 pt-3 pb-1">
                {termHeader(d.currentTab.label, d.currentTab.courses, d.currentTab.credits)}
              </div>
            )}

            <CurriculumCourseTable
              courses={d.visibleCourses}
              sections={d.blockSections}
              activeSem={d.currentTab?.sem ?? 1}
              selectedKey={null}
              transcriptByCode={d.transcriptByCode}
              attemptHistoryByCode={d.attemptHistoryByCode}
              showSemester={false}
              allowDrag={false}
              draggingCourse={null}
              validatePlacement={d.schedule.validatePlacement}
              onSelect={(c) => openCourse(c.code)}
              onDragStartCourse={() => undefined}
              onDragEndCourse={() => undefined}
              onDropToBlock={() => undefined}
              renderNote={renderNote}
            />
          </>
        )}
      </div>

    </div>
  );
}
