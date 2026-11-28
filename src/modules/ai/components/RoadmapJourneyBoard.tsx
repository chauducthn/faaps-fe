// src/modules/ai/components/RoadmapJourneyBoard.tsx
// The Study Journey board. It shows the same semester / term tabs and the same course cards, in the same
// order, as the student's Curriculum page (it reads the same data, placements included), and adds what the
// roadmap knows to every card: a review of finished courses and how to study the ones still to take.

import { useMemo, useState, type ReactNode } from 'react';
import {
  ArrowSquareOut,
  ArrowsClockwise,
  CheckCircle,
  Lightbulb,
  Medal,
  Target,
  TrendUp,
  WarningCircle,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalHeader } from '@/shared/components/ui/ModalParts';
import {
  studentEyebrowClass,
  studentPaneScrollClass,
  studentSegmentClass,
  studentSegmentListClass,
} from '@/shared/components/learning/studentStyles';
import { CurriculumCourseDetailPanel } from '../../learning/components/curriculum/CurriculumCourseDetailPanel';
import { CurriculumCourseTable } from '../../learning/components/curriculum/CurriculumCourseTable';
import { CurriculumTermBar } from '../../learning/components/curriculum/CurriculumTermBar';
import type { EffectiveCurriculumCourse } from '../../learning/components/curriculum/curriculumBlockRules';
import { classifyStatus } from '../../learning/components/curriculum/curriculumCourseHelpers';
import { useCurriculumWorkspaceData } from '../../learning/components/curriculum/useCurriculumWorkspaceData';
import type { JourneyCourse, RoadmapCourse, StudyRoadmap } from '../types/ai-student';

type Tone = NonNullable<JourneyCourse['reviewTone']>;

const TONE: Record<Tone, { label: string; cls: string; icon: typeof CheckCircle }> = {
  STRONG: { label: 'Strong', cls: 'text-emerald-700', icon: Medal },
  GOOD: { label: 'Good', cls: 'text-emerald-700', icon: CheckCircle },
  OK: { label: 'OK', cls: 'text-ink-secondary', icon: CheckCircle },
  IMPROVE: { label: 'Worth improving', cls: 'text-amber-700', icon: TrendUp },
  RETAKE: { label: 'Retake', cls: 'text-red-700', icon: WarningCircle },
  EXEMPT: { label: 'Exempted', cls: 'text-ink-secondary', icon: CheckCircle },
};

interface PlannedGuide {
  course: RoadmapCourse;
  term: string;
}

interface Guides {
  finished: Map<string, JourneyCourse>;
  now: Map<string, JourneyCourse>;
  planned: Map<string, PlannedGuide>;
}

type Guide =
  | { kind: 'finished'; review: JourneyCourse; retake?: PlannedGuide }
  | { kind: 'now'; target?: number | null; expected?: number | null; tip?: string | null }
  | { kind: 'planned'; term: string; target?: number | null; expected?: number | null; tip?: string | null }
  | { kind: 'unplanned' };

const up = (code: string | null | undefined) => (code ?? '').trim().toUpperCase();

function buildGuides(roadmap: StudyRoadmap): Guides {
  const finished = new Map<string, JourneyCourse>();
  // Oldest term first, so a later attempt of the same course wins.
  for (const term of roadmap.completedTerms ?? []) for (const c of term.courses) finished.set(up(c.courseCode), c);
  const now = new Map<string, JourneyCourse>();
  for (const c of roadmap.currentTerm?.courses ?? []) now.set(up(c.courseCode), c);
  const planned = new Map<string, PlannedGuide>();
  for (const term of roadmap.semesters) {
    for (const c of term.courses) {
      const guide = { course: c, term: term.semesterCode ?? term.title };
      planned.set(up(c.courseCode), guide);
      planned.set(`id:${c.courseId}`, guide);
    }
  }
  return { finished, now, planned };
}

function guideFor(course: EffectiveCurriculumCourse, rowCode: string | undefined, status: string, g: Guides): Guide | null {
  const code = up(course.code);
  const alt = up(rowCode);
  const plan = g.planned.get(`id:${course.courseId}`) ?? g.planned.get(code) ?? (alt ? g.planned.get(alt) : undefined);
  if (status === 'PASSED' || status === 'FAILED') {
    const review = g.finished.get(code) ?? (alt ? g.finished.get(alt) : undefined);
    if (!review) return null;
    return { kind: 'finished', review, retake: status === 'FAILED' ? plan : undefined };
  }
  if (status === 'IN_PROGRESS') {
    const now = g.now.get(code) ?? (alt ? g.now.get(alt) : undefined);
    if (!now) return null;
    return { kind: 'now', target: now.targetScore, expected: now.expectedScore, tip: now.studyTip };
  }
  if (!plan) return { kind: 'unplanned' };
  return {
    kind: 'planned',
    term: plan.term,
    target: plan.course.targetScore,
    expected: plan.course.expectedScore,
    tip: plan.course.studyTip,
  };
}

function ScoreLine({ target, expected }: { target?: number | null; expected?: number | null }) {
  if (target == null) return null;
  return (
    <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-ink-primary">
      <Target className="size-3.5 text-brand" aria-hidden />
      Aim ≥ {target.toFixed(1)}
      {expected != null && <span className="font-medium text-ink-muted">· usual {expected.toFixed(1)}</span>}
    </span>
  );
}

/** Finished courses that need nothing from the student; their card shows only the verdict. */
const QUIET_TONES = new Set<Tone>(['STRONG', 'GOOD', 'OK', 'EXEMPT']);

/**
 * What the board says about one course: a review if it is finished, study advice if it is still to take. On a
 * card ({@code compact}) a finished course shows only its verdict unless it needs action, and longer text is cut
 * to two lines with the full text in the tooltip; the course modal shows everything.
 */
function CourseGuide({ guide, compact = true }: { guide: Guide; compact?: boolean }) {
  const clamp = compact ? 'line-clamp-2' : '';
  if (guide.kind === 'finished') {
    const toneKey = guide.review.reviewTone ?? 'OK';
    const tone = TONE[toneKey] ?? TONE.OK;
    const Icon = tone.icon;
    const showReview = !!guide.review.review && (!compact || !QUIET_TONES.has(toneKey) || !!guide.retake);
    return (
      <div className="space-y-1 text-[12px] leading-relaxed">
        <p
          className={cn('flex items-center gap-1 font-semibold', tone.cls)}
          title={showReview ? undefined : guide.review.review ?? undefined}
        >
          <Icon className="size-3.5" weight="fill" aria-hidden />
          {tone.label}
          {guide.retake && (
            <span className="ml-auto inline-flex items-center gap-1 font-medium text-ink-muted">
              <ArrowsClockwise className="size-3.5" aria-hidden />
              {guide.retake.term}
              {guide.retake.course.targetScore != null && ` · aim ≥ ${guide.retake.course.targetScore.toFixed(1)}`}
            </span>
          )}
        </p>
        {showReview && (
          <p className={cn('text-ink-secondary', clamp)} title={compact ? guide.review.review ?? undefined : undefined}>
            {guide.review.review}
          </p>
        )}
      </div>
    );
  }
  if (guide.kind === 'unplanned') {
    return <p className="text-[12px] text-ink-subtle">Not scheduled in this roadmap version.</p>;
  }
  return (
    <div className="space-y-1 text-[12px] leading-relaxed">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        {guide.kind === 'planned' && (
          <span className="font-mono text-[11px] font-semibold text-brand-ink">Roadmap {guide.term}</span>
        )}
        {guide.kind === 'now' && <span className="font-semibold text-brand-ink">Studying now</span>}
        <ScoreLine target={guide.target} expected={guide.expected} />
      </p>
      {guide.tip && (
        <p className={cn('text-ink-secondary', compact ? clamp : 'flex gap-1.5')} title={compact ? guide.tip : undefined}>
          {!compact && <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />}
          <span>{guide.tip}</span>
        </p>
      )}
    </div>
  );
}

function resourceLinks(code: string, name: string, materialLink?: string | null) {
  const q = encodeURIComponent(name);
  const links: { label: string; href: string; hint: string }[] = [];
  if (materialLink) links.push({ label: 'Syllabus & materials', href: materialLink, hint: 'FLM' });
  links.push(
    { label: 'Courses on this topic', href: `https://www.coursera.org/search?query=${q}`, hint: 'Coursera' },
    { label: 'Video lectures', href: `https://www.youtube.com/results?search_query=${q}`, hint: 'YouTube' },
    {
      label: 'Notes from other students',
      href: `https://www.google.com/search?q=${encodeURIComponent(`${code} ${name} FPT University`)}`,
      hint: 'Google',
    },
  );
  return links;
}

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
  /** Shown above the cards, scrolling with them (the plan stats). */
  overview?: ReactNode;
}

export function RoadmapJourneyBoard({ roadmap, leading, trailing, overview }: BoardProps) {
  const d = useCurriculumWorkspaceData('info');
  const guides = useMemo(() => buildGuides(roadmap), [roadmap]);
  const [openCode, setOpenCode] = useState<string | null>(null);

  const guideOf = (c: EffectiveCurriculumCourse) => {
    const row = d.transcriptByCode.get(up(c.code));
    return guideFor(c, row?.courseCode, classifyStatus(row), guides);
  };

  // The open tab at a glance: what is done, how it went, and the target for what is left.
  const summary = useMemo(() => {
    const courses = d.currentTab?.courses ?? [];
    const s = { count: courses.length, credits: d.currentTab?.credits ?? 0, passed: 0, studying: 0, left: 0 };
    let gp = 0;
    let gc = 0;
    let tp = 0;
    let tc = 0;
    for (const c of courses) {
      const row = d.transcriptByCode.get(up(c.code));
      const kind = classifyStatus(row);
      if (kind === 'PASSED') s.passed += 1;
      else if (kind === 'IN_PROGRESS') s.studying += 1;
      else s.left += 1;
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
  }, [d.currentTab, d.transcriptByCode, guides]);

  const open = openCode ? d.allCourses.find((c) => c.code === openCode) ?? null : null;
  const openGuide = open ? guideOf(open) : null;
  const isLoading = d.curriculum.isLoading || d.coursesQuery.isLoading;

  const openCourse = (code: string) => {
    d.setSelectedCode(code);
    setOpenCode(code);
  };

  const navigate = (code: string) => {
    const tab = d.termTabs.find((t) => t.courses.some((c) => up(c.code) === up(code)));
    const match = d.allCourses.find((c) => up(c.code) === up(code));
    if (!tab || !match) {
      toast.info(`${code} is not in your curriculum.`);
      return;
    }
    d.setActiveTabId(tab.id);
    openCourse(match.code);
  };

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
        By Sem
      </button>
      <button
        type="button"
        onClick={() => {
          d.setViewMode('journey');
          d.setActiveTabId(null);
        }}
        className={studentSegmentClass(d.viewMode === 'journey')}
      >
        By term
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

      <div className={cn(studentPaneScrollClass, 'p-4')}>
        {overview}

        {isLoading ? (
          <div className="mt-3 space-y-2" aria-label="Loading journey">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-lg bg-surface-page" />
            ))}
          </div>
        ) : (
          <>
            {d.currentTab && (
              // The open tab at a glance; it stays pinned while the cards scroll.
              <div className="sticky -top-4 z-10 -mx-4 mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-line-soft bg-white px-4 py-2 text-[12px] text-ink-muted">
                <span className="text-[13px] font-semibold text-ink-primary">
                  {d.currentTab.label}
                  <span className="ml-1.5 font-medium text-ink-muted">
                    {summary.count} {summary.count === 1 ? 'course' : 'courses'} · {summary.credits} cr
                  </span>
                </span>
                {/* Only the figures that say something: zero counts and empty targets stay hidden. */}
                <Stat label="Passed" value={`${summary.passed}/${summary.count}`} tone={summary.passed === summary.count && summary.count > 0 ? 'text-emerald-700' : undefined} />
                {summary.studying > 0 && <Stat label="Studying" value={summary.studying} />}
                {summary.left > 0 && <Stat label="To take" value={summary.left} />}
                {summary.gpa != null && <Stat label="GPA" value={summary.gpa.toFixed(2)} />}
                {summary.target != null && <Stat label="Aim" value={`≥ ${summary.target.toFixed(2)}`} tone="text-brand-ink" />}
              </div>
            )}

            <CurriculumCourseTable
              courses={d.visibleCourses}
              sections={d.blockSections}
              activeSem={d.currentTab?.sem ?? 1}
              selectedKey={open ? `${open.semesterNumber}-${open.code}-${open.courseId}` : null}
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
              renderNote={(c) => {
                const g = guideOf(c);
                return g ? (
                  <div className="border-t border-line-soft pt-2">
                    <CourseGuide guide={g} />
                  </div>
                ) : null;
              }}
            />
          </>
        )}
      </div>

      <Modal
        open={!!open}
        onClose={() => setOpenCode(null)}
        title={open ? `${open.code} details` : 'Course details'}
        className="max-w-[760px]"
      >
        {open && (
          <>
            <ModalHeader
              title={`${open.code} · ${open.name}`}
              description={`${d.selectedTermLabel ?? `Sem ${open.semesterNumber}`} · ${open.credits} credits`}
              onClose={() => setOpenCode(null)}
            />
            <ModalBody className="min-h-0 flex-1 space-y-3 overflow-y-auto">
              {openGuide && openGuide.kind !== 'unplanned' && (
                <section className="rounded-lg border border-brand/20 bg-brand-soft/40 p-3.5">
                  <p className={cn(studentEyebrowClass, 'mb-1.5')}>
                    {openGuide.kind === 'finished' ? 'How it went' : 'How to study it'}
                  </p>
                  <CourseGuide guide={openGuide} compact={false} />
                </section>
              )}
              <section className="rounded-lg border border-line p-3.5">
                <p className={cn(studentEyebrowClass, 'mb-2')}>Materials & references</p>
                <ul className="grid gap-1.5 sm:grid-cols-2">
                  {resourceLinks(open.code, open.name, d.adaptedDetail?.materialLink).map((l) => (
                    <li key={l.href}>
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 rounded-md border border-line bg-white px-3 py-2 text-[12px] font-medium text-ink-secondary transition-colors hover:border-brand/40 hover:text-brand-ink"
                      >
                        <span>{l.label}</span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-ink-subtle">
                          {l.hint}
                          <ArrowSquareOut className="size-3.5" aria-hidden />
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
              <CurriculumCourseDetailPanel
                selected={open}
                termLabel={d.selectedTermLabel}
                detail={d.adaptedDetail}
                curriculumCodes={d.curriculumCodes}
                transcriptRow={d.transcriptByCode.get(up(open.code))}
                attemptHistory={d.attemptHistoryByCode.get(up(open.code))}
                isLoading={d.detailQuery.isLoading || d.detailQuery.isFetching}
                onNavigate={navigate}
              />
            </ModalBody>
          </>
        )}
      </Modal>
    </div>
  );
}
