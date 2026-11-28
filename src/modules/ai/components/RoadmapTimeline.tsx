// src/components/ai/RoadmapTimeline.tsx
// Hiển thị Lộ trình học do AI sinh — dạng Timeline dọc theo học kỳ.
// Dữ liệu là JSON cấu trúc từ backend (StudyRoadmap), mỗi kỳ là một node,
// mỗi môn là một thẻ con với tín chỉ / trạng thái / môn tiên quyết.

import { ArrowCounterClockwise, BookOpen, CheckCircle as CheckCircle2, CircleDashed, Clock as Clock3, Flag, Lightbulb, SpinnerGap as LoaderCircle, Sparkle as Sparkles } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { StatusPill, type StatusPillTone } from '@/shared/components/ui/StatusPill';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { studentEyebrowClass, studentTagClass } from '@/shared/components/learning/studentStyles';
import type {
  RoadmapCourse,
  RoadmapGoalCheck,
  RoadmapCourseStatus,
  RoadmapSemester,
  RoadmapSemesterStatus,
  StudyRoadmap,
} from '../types/ai-student';

/** Semester status: success for done, brand for in-progress, neutral for the rest. */
const SEMESTER_STYLES: Record<
  RoadmapSemesterStatus,
  { label: string; dot: string; badge: StatusPillTone }
> = {
  COMPLETED: { label: 'Completed', dot: 'bg-emerald-600', badge: 'success' },
  IN_PROGRESS: { label: 'In Progress', dot: 'bg-brand', badge: 'brand' },
  PLANNED: { label: 'Planned', dot: 'bg-ink-subtle', badge: 'neutral' },
  SUGGESTED: { label: 'AI Suggested', dot: 'bg-ink-secondary', badge: 'neutral' },
};

const COURSE_STYLES: Record<
  RoadmapCourseStatus,
  { label: string; icon: typeof CheckCircle2; tone: StatusPillTone }
> = {
  PASSED: { label: 'Passed', icon: CheckCircle2, tone: 'success' },
  IN_PROGRESS: { label: 'In Progress', icon: LoaderCircle, tone: 'brand' },
  PLANNED: { label: 'Planned', icon: Clock3, tone: 'neutral' },
  SUGGESTED: { label: 'Suggested', icon: Sparkles, tone: 'neutral' },
  FAILED: { label: 'Not Passed', icon: CircleDashed, tone: 'danger' },
};

const PRIORITY_LABEL: Record<RoadmapCourse['priority'], string> = {
  HIGH: 'High priority',
  MEDIUM: 'Medium priority',
  LOW: 'Low priority',
};

function CourseCard({ course }: { course: RoadmapCourse }) {
  const style = COURSE_STYLES[course.status];
  const Icon = style.icon;

  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2.5 transition-colors hover:border-ink-subtle/50">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold tracking-tight text-ink-primary">
            <span className="text-brand">{course.courseCode}</span>
            {' · '}
            {course.courseName}
          </p>
          <p className="mt-0.5 text-[12px] text-ink-muted">
            {course.credits} credits
            {course.categoryName ? ` · ${course.categoryName}` : ''}
            {course.isMandatory ? ' · Required' : ' · Elective'}
            {' · '}
            {PRIORITY_LABEL[course.priority]}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {course.retake && (
            <StatusPill tone="danger" icon={<ArrowCounterClockwise className="size-3" />}>
              Retake
            </StatusPill>
          )}
          <StatusPill tone={style.tone} icon={<Icon className="size-3" />}>
            {style.label}
          </StatusPill>
        </div>
      </div>
      {course.reason && (
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink-muted">
          <span className="font-semibold text-ink-primary">Why this term: </span>
          {course.reason}
        </p>
      )}
      {course.studyTip && (
        <p className="mt-1 flex gap-1.5 text-[12px] leading-relaxed text-ink-muted">
          <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-ink-subtle" aria-hidden />
          <span>
            <span className="font-semibold text-ink-primary">How to study: </span>
            {course.studyTip}
          </span>
        </p>
      )}
      {course.prerequisites.length > 0 && (
        <p className="mt-1 text-[11px] text-ink-subtle">
          Prerequisites: <span className="font-medium text-ink-muted">{course.prerequisites.join(', ')}</span>
        </p>
      )}
    </div>
  );
}

function SemesterNode({ semester, isLast }: { semester: RoadmapSemester; isLast: boolean }) {
  const style = SEMESTER_STYLES[semester.status];

  return (
    <li className="relative flex gap-3 pb-4 last:pb-0">
      {/* Trục timeline */}
      {!isLast && <span className="absolute bottom-0 left-[13px] top-8 w-0.5 bg-line" aria-hidden="true" />}
      <span
        className={cn('z-10 mt-1 flex size-7 shrink-0 items-center justify-center rounded-full text-white shadow-2xs', style.dot)}
      >
        {semester.status === 'COMPLETED' ? (
          <CheckCircle2 className="size-4" />
        ) : semester.status === 'IN_PROGRESS' ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : semester.status === 'SUGGESTED' ? (
          <Sparkles className="size-4" />
        ) : (
          <Flag className="size-4" />
        )}
      </span>

      <div className="min-w-0 flex-1 rounded-lg border border-line bg-surface-page p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-ink-primary">
              Term {semester.semesterNumber} · {semester.title}
            </h3>
            <p className="mt-0.5 text-[12px] text-ink-muted">
              {semester.semesterCode ? `${semester.semesterCode} · ` : ''}
              {semester.totalCredits} credits · {semester.courses.length} courses
            </p>
          </div>
          <StatusPill tone={style.badge}>{style.label}</StatusPill>
        </div>

        {(semester.studyMethod || semester.note) && (
          <div className="mt-2 rounded-md bg-white px-3 py-2 text-[12px] leading-relaxed text-ink-muted ring-1 ring-inset ring-line">
            {semester.studyMethod && (
              <p>
                <span className="font-semibold text-ink-primary">Study method: </span>
                {semester.studyMethod}
              </p>
            )}
            {semester.note && <p className={cn(semester.studyMethod && 'mt-1 text-ink-subtle')}>{semester.note}</p>}
          </div>
        )}

        <div className="mt-2.5 grid gap-2 md:grid-cols-2 2xl:grid-cols-3">
          {semester.courses.map((c) => (
            <CourseCard key={c.courseId} course={c} />
          ))}
        </div>
      </div>
    </li>
  );
}

function GoalCheckStrip({ check }: { check: RoadmapGoalCheck }) {
  const onTrackLabel = check.onTrack == null ? 'No target set' : check.onTrack ? 'On track' : 'Behind target';
  const cells: { label: string; value: string; meta?: string; tone?: 'success' | 'danger' }[] = [
    { label: 'Start term', value: check.startTerm ?? '—', meta: `${check.remainingCredits} credits left` },
    {
      label: 'Target graduation',
      value: check.targetGraduationTerm ?? '—',
      meta: onTrackLabel,
      tone: check.onTrack == null ? undefined : check.onTrack ? 'success' : 'danger',
    },
    { label: 'Projected graduation', value: check.projectedGraduationTerm ?? '—', meta: `~${check.recommendedCreditsPerTerm} credits / term` },
    {
      label: 'Needed average',
      value: check.requiredAverageScore == null ? '—' : check.requiredAverageScore > 10 ? '> 10' : check.requiredAverageScore.toFixed(2),
      meta:
        check.targetGpa == null
          ? 'Set a target GPA'
          : `GPA ${check.currentGpa?.toFixed(2) ?? '—'} → ${check.targetGpa.toFixed(2)}`,
      tone: check.requiredAverageScore != null && check.requiredAverageScore > 10 ? 'danger' : undefined,
    },
  ];
  return (
    <dl className="mt-3 grid grid-cols-2 divide-line-soft overflow-hidden rounded-lg border border-line bg-white md:grid-cols-4 md:divide-x" data-testid="roadmap-goal-check">
      {cells.map((cell) => (
        <div key={cell.label} className="px-3 py-2.5">
          <dt className={studentEyebrowClass}>{cell.label}</dt>
          <dd className="mt-0.5 text-[15px] font-semibold tabular-nums tracking-tight text-ink-primary">{cell.value}</dd>
          {cell.meta && (
            <dd
              className={cn(
                'mt-0.5 text-[12px] font-medium',
                cell.tone === 'success' ? 'text-emerald-700' : cell.tone === 'danger' ? 'text-red-700' : 'text-ink-muted',
              )}
            >
              {cell.meta}
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}

/** One-line summary of the plan: totals, the goals it was built for, and when it was generated. */
export function RoadmapOverview({ roadmap }: { roadmap: StudyRoadmap }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-ink-primary">
          <BookOpen className="size-4 text-brand" aria-hidden />
          {roadmap.totalSemesters} terms · {roadmap.totalCredits} credits
        </p>
        <p className="text-[11px] font-medium text-ink-subtle">
          Generated {new Date(roadmap.generatedAt).toLocaleString('en-GB')}
        </p>
      </div>
      <p className="mt-0.5 truncate text-[12px] text-ink-muted" title={roadmap.summary}>
        {roadmap.summary}
      </p>
      {roadmap.goalCheck && <GoalCheckStrip check={roadmap.goalCheck} />}
    </div>
  );
}

/** Warnings and study methods: what to know before registering. */
export function RoadmapAdvice({ roadmap }: { roadmap: StudyRoadmap }) {
  const warnings = roadmap.warnings ?? [];
  const methods = roadmap.studyMethods ?? [];
  if (warnings.length === 0 && methods.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      {warnings.length > 0 && (
        <InlineAlert tone="warning" title="Check before you register">
          <ul className="list-disc space-y-0.5 pl-4">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </InlineAlert>
      )}

      {methods.length > 0 && (
        <div className="rounded-lg border border-line bg-surface-page p-3.5">
          <p className={cn(studentEyebrowClass, 'flex items-center gap-1.5')}>
            <Lightbulb className="size-3.5" aria-hidden />
            Recommended study methods
          </p>
          <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-ink-secondary">
            {methods.map((m) => (
              <li key={m} className="flex gap-2">
                <span className="mt-[6px] size-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                {m}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The term-by-term timeline. */
export function RoadmapTermList({ roadmap }: { roadmap: StudyRoadmap }) {
  return (
    <ol>
      {roadmap.semesters.map((s, i) => (
        <SemesterNode
          key={`${s.semesterNumber}-${s.semesterCode ?? 'plan'}`}
          semester={s}
          isLast={i === roadmap.semesters.length - 1}
        />
      ))}
    </ol>
  );
}

/** Everything in one column, for places without a split layout. */
export function RoadmapTimeline({ roadmap }: { roadmap: StudyRoadmap }) {
  return (
    <div className="flex flex-col gap-4">
      <RoadmapOverview roadmap={roadmap} />
      <RoadmapAdvice roadmap={roadmap} />
      <RoadmapTermList roadmap={roadmap} />
    </div>
  );
}
