// Course Learning Plan / Goals: what the student wants from this course, one goal per row. Stored in the plan's
// learning goal text, one goal per line, so older single-goal plans show as one goal.

import { useState, type FormEvent } from 'react';
import { Check, PencilSimple, Plus, Target, X } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { studentEyebrowClass } from '@/shared/components/learning/studentStyles';

export const MAX_GOALS = 12;

/** The goals of a learning goal text: one per non-empty line. */
export function splitGoals(text: string | null | undefined): string[] {
  return (text ?? '')
    .split(/\r?\n/)
    .map((g) => g.trim())
    .filter(Boolean);
}

interface Props {
  goals: string[];
  busy: boolean;
  /** Saves the whole list (a new plan version). */
  onSave: (next: string[]) => void;
}

const iconButton =
  'inline-flex size-7 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors ' +
  'hover:bg-surface-hover hover:text-ink-primary disabled:opacity-40';

export function LearningPlanGoals({ goals, busy, onSave }: Props) {
  const [adding, setAdding] = useState('');
  const [editing, setEditing] = useState<{ index: number; text: string } | null>(null);

  const add = (e: FormEvent) => {
    e.preventDefault();
    const text = adding.trim();
    if (!text || goals.length >= MAX_GOALS) return;
    onSave([...goals, text]);
    setAdding('');
  };

  const commitEdit = () => {
    if (!editing) return;
    const text = editing.text.trim();
    if (text && text !== goals[editing.index]) onSave(goals.map((g, i) => (i === editing.index ? text : g)));
    setEditing(null);
  };

  return (
    <section aria-label="Goals" className="px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className={studentEyebrowClass}>Goals</p>
        <span className="text-[11px] tabular-nums text-ink-subtle">
          {goals.length}/{MAX_GOALS}
        </span>
      </div>

      {goals.length > 0 && (
        <ol className="mt-1.5 space-y-0.5">
          {goals.map((goal, index) => (
            <li key={`${index}-${goal}`} className="group flex min-h-8 items-center gap-2 rounded-md px-1 hover:bg-surface-hover">
              <Target className="size-4 shrink-0 text-ink-subtle" aria-hidden />
              {editing?.index === index ? (
                <>
                  <input
                    autoFocus
                    aria-label={`Edit goal ${index + 1}`}
                    value={editing.text}
                    maxLength={300}
                    onChange={(e) => setEditing({ index, text: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitEdit();
                      if (e.key === 'Escape') setEditing(null);
                    }}
                    className="h-7 min-w-0 flex-1 rounded-md border border-line bg-white px-2 text-[13px] text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  />
                  <button type="button" onClick={commitEdit} disabled={busy} aria-label="Save goal" className={iconButton}>
                    <Check className="size-3.5" aria-hidden />
                  </button>
                </>
              ) : (
                <>
                  <span className="min-w-0 flex-1 text-[13px] text-ink-primary">{goal}</span>
                  <span className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => setEditing({ index, text: goal })}
                      disabled={busy}
                      aria-label={`Edit goal: ${goal}`}
                      className={iconButton}
                    >
                      <PencilSimple className="size-3.5" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSave(goals.filter((_, i) => i !== index))}
                      disabled={busy}
                      aria-label={`Remove goal: ${goal}`}
                      className={iconButton}
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </span>
                </>
              )}
            </li>
          ))}
        </ol>
      )}

      {goals.length < MAX_GOALS && (
        <form onSubmit={add} className={cn('flex items-center gap-2', goals.length > 0 ? 'mt-1.5' : 'mt-2')}>
          <input
            aria-label="New goal"
            value={adding}
            maxLength={300}
            disabled={busy}
            onChange={(e) => setAdding(e.target.value)}
            placeholder={goals.length === 0 ? 'Example: Score 8+ on the final exam' : 'Add another goal'}
            className="h-8 min-w-0 flex-1 rounded-md border border-line bg-white px-2.5 text-[13px] text-ink-primary placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
          <button
            type="submit"
            disabled={busy || !adding.trim()}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-line bg-white px-2.5 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary disabled:opacity-50"
          >
            <Plus className="size-3.5" aria-hidden /> Add
          </button>
        </form>
      )}
    </section>
  );
}
