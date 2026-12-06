// Row of summary tiles at the top of the student dashboard: credits, GPA, courses, latest standing.

import { Medal as Award, BookBookmark as BookCheck, GraduationCap, Star } from '@phosphor-icons/react';
import { AdminStatTile } from '@/modules/management/components/AdminStatTile';
import { studentProgressFillClass, studentProgressTrackClass } from '@/shared/components/learning/studentStyles';
import type { Progress } from '../../academic/services/studentAcademicService';

const STANDING_LABEL: Record<string, string> = {
  GOOD: 'Good standing',
  GOOD_STANDING: 'Good standing',
  PROBATION: 'Academic probation',
  WARNING: 'Warning',
  DEAN_LIST: 'Dean list',
};

const standingLabel = (value: string) =>
  STANDING_LABEL[value] ?? value.replaceAll('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());

export function ProgressSummary({ progress, isLoading }: { progress: Progress | undefined; isLoading: boolean }) {
  if (isLoading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <AdminStatTile key={i} label="Loading" value="" isLoading />
        ))}
      </div>
    );
  }
  if (!progress) return null;

  const percent =
    progress.requiredCredits > 0 ? Math.min(100, Math.round((progress.earnedCredits / progress.requiredCredits) * 100)) : 0;
  // A term still in progress has no grades yet, so standing comes from the latest graded term.
  const latest =
    [...progress.semesters].reverse().find((s) => s.semesterGpa != null && s.semesterGpa > 0) ??
    progress.semesters[progress.semesters.length - 1];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <AdminStatTile
        icon={<GraduationCap />}
        label="Credits earned"
        tone="brand"
        value={progress.earnedCredits}
        meta={`/ ${progress.requiredCredits}`}
        footer={
          <div
            className={studentProgressTrackClass}
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Credits earned"
          >
            <div className={studentProgressFillClass} style={{ width: `${percent}%` }} />
          </div>
        }
      />
      <AdminStatTile
        icon={<Star />}
        label="Cumulative GPA"
        tone="neutral"
        value={progress.currentGpa ? progress.currentGpa.toFixed(2) : '—'}
        meta="/ 10"
      />
      <AdminStatTile
        icon={<BookCheck />}
        label="Courses passed"
        tone="success"
        value={progress.completedCourses}
        meta={`/ ${progress.curriculumCourses}`}
      />
      <AdminStatTile
        icon={<Award />}
        label="Latest standing"
        tone="neutral"
        value={latest ? standingLabel(latest.standing) : '—'}
        meta={latest ? `${latest.name} · GPA ${latest.semesterGpa ? latest.semesterGpa.toFixed(2) : '—'}` : 'Import transcript to calculate'}
      />
    </div>
  );
}
