// src/modules/ai/components/RoadmapTimeline.tsx
// Stat tiles with the plan size, when it was made and how it compares with the goals.

import { cn } from '@/shared/lib/utils';
import { studentEyebrowClass } from '@/shared/components/learning/studentStyles';
import type { StudyRoadmap } from '../types/ai-student';

interface Cell {
  label: string;
  value: string;
  meta?: string;
  title?: string;
  tone?: 'success' | 'danger';
}

/** Short date for the strip ("28/11/2026"); the full time stays in the tooltip. */
function formatGenerated(iso: string, withTime = false): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export interface JourneyProgress {
  currentGpa: number | null;
  passedCredits: number;
  remainingCredits: number;
  totalCredits: number;
}

/**
 * Plan size and date, where the student stands (GPA, credits left), then the goal check: graduation term and the
 * average needed on the remaining credits. Secondary details live in each cell's tooltip. {@code source} says
 * where this version comes from (AI model, own edit). {@code progress} is the live state; without it the plan's own figures are used.
 */
export function RoadmapOverview({
  roadmap,
  source,
  progress,
}: {
  roadmap: StudyRoadmap;
  source?: string | null;
  progress?: JourneyProgress;
}) {
  const check = roadmap.goalCheck;
  const gpa = progress?.currentGpa ?? check?.currentGpa ?? null;
  const left = progress?.remainingCredits ?? check?.remainingCredits ?? null;
  const cells: Cell[] = [
    {
      label: source ?? 'Plan',
      value: `${roadmap.totalSemesters} terms · ${roadmap.totalCredits} cr`,
      meta: formatGenerated(roadmap.generatedAt),
      title: [`Generated ${formatGenerated(roadmap.generatedAt, true)}`, roadmap.summary].filter(Boolean).join('\n'),
    },
    {
      label: 'GPA',
      value: gpa == null ? '—' : gpa.toFixed(2),
      meta: check?.targetGpa != null ? `Target ${check.targetGpa.toFixed(2)}` : undefined,
    },
    {
      label: 'Credits left',
      value: left == null ? '—' : String(left),
      meta: progress ? `${progress.passedCredits}/${progress.totalCredits} done` : undefined,
      title: check?.startTerm ? `Planned from ${check.startTerm}` : undefined,
    },
  ];
  if (check) {
    // Target and projected graduation share one cell; the projection only shows when it differs.
    const projected = check.projectedGraduationTerm;
    const differs = projected != null && projected !== check.targetGraduationTerm;
    cells.push(
      {
        label: 'Graduation',
        value: check.targetGraduationTerm ?? projected ?? '—',
        meta:
          check.onTrack == null
            ? undefined
            : check.onTrack
              ? 'On track'
              : differs
                ? `Behind · ${projected}`
                : 'Behind target',
        title: `Projected ${projected ?? '—'} · ~${check.recommendedCreditsPerTerm} credits / term`,
        tone: check.onTrack == null ? undefined : check.onTrack ? 'success' : 'danger',
      },
      {
        label: 'Needed avg',
        value:
          check.requiredAverageScore == null ? '—' : check.requiredAverageScore > 10 ? '> 10' : check.requiredAverageScore.toFixed(2),
        title: 'Average needed on the credits left to reach the target GPA',
        tone: check.requiredAverageScore != null && check.requiredAverageScore > 10 ? 'danger' : undefined,
      },
    );
  }
  return (
    // Separate tiles above the roadmap, like the stat tiles of the admin pages.
    <dl className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5" data-testid="roadmap-goal-check">
      {cells.map((cell) => (
        <div
          key={cell.label}
          className="min-w-0 rounded-lg border border-line bg-white px-3.5 py-2.5 shadow-2xs"
          title={cell.title}
        >
          <dt className={cn(studentEyebrowClass, 'truncate')}>{cell.label}</dt>
          <dd
            className={cn(
              'mt-0.5 truncate text-base font-semibold tabular-nums tracking-tight',
              !cell.meta && cell.tone === 'danger' ? 'text-red-700' : 'text-ink-primary',
            )}
          >
            {cell.value}
          </dd>
          {cell.meta && (
            <dd
              className={cn(
                'truncate text-[11px] font-medium',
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
