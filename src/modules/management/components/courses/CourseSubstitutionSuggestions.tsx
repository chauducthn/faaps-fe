// Suggests replacement courses for a curriculum course so an admin can turn a
// structural hint (same subject prefix + credits) into a declared substitution.
//
// Nothing here is applied automatically: a wrong equivalence would corrupt the
// graduation audit, so the admin has to confirm the course, the cohort and the reason.
import { useEffect, useState } from 'react';
import { Lightbulb, Sparkle, Warning } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { courseSubstitutionService, type SubstitutionSuggestion } from '../../services/course-substitution.service';

export function CourseSubstitutionSuggestions({
  courseId,
  onPick,
  isDeclaring,
}: {
  courseId: string;
  /** Called with the picked suggestion so the form can fill it in. */
  onPick: (suggestion: SubstitutionSuggestion) => void;
  isDeclaring?: boolean;
}) {
  const [suggestions, setSuggestions] = useState<SubstitutionSuggestion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void courseSubstitutionService
      .suggestions(courseId)
      .then((list) => {
        if (!cancelled) setSuggestions(list);
      })
      .catch(() => {
        if (!cancelled) setSuggestions([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  if (loading) {
    return (
      <p className="text-[11px] text-ink-subtle" role="status">
        Looking for replacement candidates…
      </p>
    );
  }

  if (suggestions.length === 0) return null;

  return (
    <div className="rounded-lg border border-line bg-surface-page/60 p-3">
      <div className="flex items-center gap-1.5">
        <Lightbulb className="size-3.5 text-brand" />
        <h4 className="text-[12px] font-semibold text-ink-primary">Possible replacements</h4>
        <span className="rounded-sm bg-line-soft px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-ink-muted">
          {suggestions.length}
        </span>
      </div>
      <ul className="mt-2 space-y-1.5">
        {suggestions.slice(0, 6).map((s) => (
          <li key={s.code} className="flex items-start justify-between gap-3 rounded-md bg-white px-2.5 py-1.5 ring-1 ring-line">
            <div className="min-w-0">
              <p className="truncate text-[12px] text-ink-secondary">
                <span className="font-mono text-[11px] font-bold text-ink-primary">{s.code}</span>
                <span className="ml-1.5">{s.name}</span>
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] text-ink-subtle">
                <Sparkle className="size-2.5" />
                {s.reason}
              </p>
            </div>
            <button
              type="button"
              disabled={isDeclaring}
              onClick={() => onPick(s)}
              className="shrink-0 rounded-md bg-brand px-2 py-1 text-[10px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              Use
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 flex items-start gap-1 text-[10px] leading-relaxed text-ink-subtle">
        <Warning className="mt-px size-3 shrink-0" />
        Suggestions are hints only. Confirm the course, the cohort and the reason before declaring a substitution.
      </p>
    </div>
  );
}
