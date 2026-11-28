import { cn } from '@/shared/lib/utils';
import type { CourseDetail } from '../../../academic/types/course';

interface Props {
  prereqs: NonNullable<CourseDetail['relations']>;
  replacements: NonNullable<CourseDetail['relations']>;
  referencedBy: NonNullable<CourseDetail['referencedBy']>;
  onNavigate: (code: string) => void;
}

const SECTION_LABEL = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle';

export function CourseRelationsContent({ prereqs, replacements, referencedBy, onNavigate }: Props) {
  return (
    <div className="space-y-3">
      {prereqs.length > 0 && (
        <div>
          <p className={cn('mb-1.5', SECTION_LABEL)}>Prerequisites ({prereqs.length})</p>
          <div className="flex flex-wrap gap-1.5">
            {prereqs.map((r, idx) => (
              <button
                key={`${r.otherCourseCode}-${idx}`}
                type="button"
                onClick={() => onNavigate(r.otherCourseCode)}
                title={r.otherCourseName}
                className="rounded-md border border-line bg-surface-page px-2.5 py-1 font-mono text-[12px] font-semibold text-ink-secondary transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand-ink"
              >
                {r.otherCourseCode}
              </button>
            ))}
          </div>
        </div>
      )}
      {replacements.length > 0 && (
        <div>
          <p className={cn('mb-1.5', SECTION_LABEL)}>Equivalent / Replacement</p>
          <div className="flex flex-wrap gap-1.5">
            {replacements.map((r, idx) => (
              <button
                key={`${r.otherCourseCode}-${idx}`}
                type="button"
                onClick={() => onNavigate(r.otherCourseCode)}
                className="rounded-md border border-line bg-surface-page px-2.5 py-1 font-mono text-[12px] font-semibold text-ink-secondary transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand-ink"
              >
                {r.otherCourseCode}
              </button>
            ))}
          </div>
        </div>
      )}
      {referencedBy.length > 0 && (
        <div>
          <p className={cn('mb-1.5', SECTION_LABEL)}>Unlocks ({referencedBy.length})</p>
          <div className="flex flex-wrap gap-1.5">
            {referencedBy.map((r) => (
              <button
                key={r.courseId}
                type="button"
                onClick={() => onNavigate(r.courseCode)}
                title={r.courseName}
                className="rounded-md border border-line bg-surface-page px-2.5 py-1 font-mono text-[12px] font-semibold text-ink-secondary transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand-ink"
              >
                {r.courseCode}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
