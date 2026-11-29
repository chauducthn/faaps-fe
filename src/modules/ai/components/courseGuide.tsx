// What the roadmap the student follows says about one course: a review of a finished course ("How it went") or
// how to study one still to take, plus links to materials. Shared by the Study Journey board and the Course
// Learning Plan.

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
import { cn } from '@/shared/lib/utils';
import { studentEyebrowClass } from '@/shared/components/learning/studentStyles';
import type { EffectiveCurriculumCourse } from '../../learning/components/curriculum/curriculumBlockRules';
import type { JourneyCourse, RoadmapCourse, StudyGuide, StudyRoadmap } from '../types/ai-student';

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

export interface Guides {
  finished: Map<string, JourneyCourse>;
  now: Map<string, JourneyCourse>;
  planned: Map<string, PlannedGuide>;
}

export type Guide =
  | { kind: 'finished'; review: JourneyCourse; retake?: PlannedGuide }
  | { kind: 'now'; target?: number | null; expected?: number | null; tip?: string | null }
  | {
      kind: 'planned';
      term: string;
      target?: number | null;
      expected?: number | null;
      tip?: string | null;
      guide?: StudyGuide | null;
    }
  | { kind: 'unplanned' };

export const up = (code: string | null | undefined) => (code ?? '').trim().toUpperCase();

export function buildGuides(roadmap: StudyRoadmap): Guides {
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

export function guideFor(course: EffectiveCurriculumCourse, rowCode: string | undefined, status: string, g: Guides): Guide | null {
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
    guide: plan.course.guide ?? null,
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
export function CourseGuide({ guide, compact = true }: { guide: Guide; compact?: boolean }) {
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
        {/* A failed course to retake: the AI guide for the retake. */}
        {!compact && guide.retake?.course.guide && <StudyGuideDetails guide={guide.retake.course.guide} />}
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
      {!compact && guide.kind === 'planned' && guide.guide && <StudyGuideDetails guide={guide.guide} />}
    </div>
  );
}

const RESOURCE_KIND: Record<string, string> = {
  book: 'Book',
  docs: 'Docs',
  course: 'Course',
  video: 'Video',
  practice: 'Practice',
  tool: 'Tool',
};

/** The AI planner's study guide for a course: how to study it, what to master, the score plan and references. */
export function StudyGuideDetails({ guide }: { guide: StudyGuide }) {
  return (
    <div className="mt-2 space-y-2.5 border-t border-brand/15 pt-2.5 text-[12px] leading-relaxed">
      <div>
        <p className="flex items-baseline justify-between gap-2 font-semibold text-ink-primary">
          How to study it
          {guide.weeklyHours != null && (
            <span className="text-[11px] font-medium text-ink-muted">~{guide.weeklyHours} h / week self-study</span>
          )}
        </p>
        <p className="mt-0.5 text-ink-secondary">{guide.approach}</p>
      </div>
      {guide.focus.length > 0 && (
        <div>
          <p className="font-semibold text-ink-primary">Focus on</p>
          <ul className="mt-0.5 space-y-0.5">
            {guide.focus.map((f) => (
              <li key={f} className="flex gap-1.5 text-ink-secondary">
                <span className="mt-[7px] size-1 shrink-0 rounded-full bg-brand" aria-hidden />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {guide.scorePlan && (
        <div>
          <p className="font-semibold text-ink-primary">Score plan</p>
          <p className="mt-0.5 text-ink-secondary">{guide.scorePlan}</p>
        </div>
      )}
      {guide.resources.length > 0 && (
        <div>
          <p className="font-semibold text-ink-primary">References</p>
          <ul className="mt-0.5 space-y-1">
            {guide.resources.map((r) => (
              <li key={r.title} className="text-ink-secondary">
                {r.kind && (
                  <span className="mr-1.5 rounded-sm bg-surface-page px-1 py-px text-[10px] font-semibold text-ink-muted ring-1 ring-inset ring-line">
                    {RESOURCE_KIND[r.kind] ?? r.kind}
                  </span>
                )}
                <span className="font-medium text-ink-primary">{r.title}</span>
                {r.note && <span className="text-ink-muted"> · {r.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function resourceLinks(code: string, name: string, materialLink?: string | null) {
  const q = encodeURIComponent(name);
  const links: { label: string; href: string; hint: string }[] = [];
  if (materialLink) links.push({ label: 'FLM syllabus', href: materialLink, hint: 'Syllabus & materials' });
  links.push(
    { label: 'Coursera', href: `https://www.coursera.org/search?query=${q}`, hint: 'Courses on this topic' },
    { label: 'YouTube', href: `https://www.youtube.com/results?search_query=${q}`, hint: 'Video lectures' },
    {
      label: 'Student notes',
      href: `https://www.google.com/search?q=${encodeURIComponent(`${code} ${name} FPT University`)}`,
      hint: 'Google search',
    },
  );
  return links;
}


/** The roadmap's note on a course, in a tinted box: "How it went" for a finished one, "How to study it" otherwise. */
export function CourseGuideSection({ guide, source }: { guide: Guide | null; source?: string }) {
  if (!guide || guide.kind === 'unplanned') return null;
  return (
    <section className="rounded-lg border border-brand/20 bg-brand-soft/40 px-3 py-2.5">
      <p className="mb-1 flex items-baseline justify-between gap-2">
        <span className={studentEyebrowClass}>{guide.kind === 'finished' ? 'How it went' : 'How to study it'}</span>
        {source && <span className="text-[11px] text-ink-subtle">{source}</span>}
      </p>
      <CourseGuide guide={guide} compact={false} />
    </section>
  );
}

/** Syllabus link (when known) and searches on learning sites, as one row of small links. */
export function CourseMaterialsSection({ code, name, materialLink }: { code: string; name: string; materialLink?: string | null }) {
  return (
    <section aria-label="Materials & references" className="flex flex-wrap items-center gap-1.5">
      <span className={cn(studentEyebrowClass, 'mr-1')}>Materials</span>
      {resourceLinks(code, name, materialLink).map((l) => (
        <a
          key={l.href}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          title={`${l.label} (${l.hint})`}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-white px-2 text-[12px] font-medium text-ink-secondary transition-colors hover:border-brand/40 hover:text-brand-ink"
        >
          {l.label}
          <ArrowSquareOut className="size-3 text-ink-subtle" aria-hidden />
        </a>
      ))}
    </section>
  );
}
