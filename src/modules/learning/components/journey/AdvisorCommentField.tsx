// Note the student attaches to a study plan, with quick prompts for the questions advisors see most.

import { ChatText, Plus } from '@phosphor-icons/react';

export const MAX_ADVISOR_COMMENT_LENGTH = 2000;

const QUICK_PROMPTS = [
  'Is this credit load manageable for me?',
  'Can I take any course earlier or later?',
  'Please check my retake courses.',
  'Does this plan keep me on track to graduate?',
];

interface AdvisorCommentFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Appends a prompt on its own line, never past the length limit and never twice. */
export function appendPrompt(current: string, prompt: string): string {
  if (current.includes(prompt)) return current;
  const next = current.trim() ? `${current.trimEnd()}\n${prompt}` : prompt;
  return next.slice(0, MAX_ADVISOR_COMMENT_LENGTH);
}

export function AdvisorCommentField({ value, onChange }: AdvisorCommentFieldProps) {
  const nearLimit = value.length > MAX_ADVISOR_COMMENT_LENGTH * 0.9;

  return (
    <section aria-label="Comment for advisor" className="rounded-lg border border-line bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
        <label htmlFor="study-plan-advisor-comment" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-primary">
          <ChatText className="size-4 text-brand" aria-hidden />
          Comment for advisor
          <span className="text-xs font-normal text-ink-subtle">(optional)</span>
        </label>
        <span className={`text-[11px] tabular-nums ${nearLimit ? 'font-semibold text-amber-700' : 'text-ink-subtle'}`}>
          {value.length}/{MAX_ADVISOR_COMMENT_LENGTH}
        </span>
      </div>

      <div className="space-y-2.5 p-4">
        <div className="flex flex-wrap gap-1.5" aria-label="Quick prompts">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onChange(appendPrompt(value, prompt))}
              disabled={value.includes(prompt)}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-page px-2.5 py-1 text-xs text-ink-secondary transition-colors hover:border-brand/40 hover:text-brand-ink disabled:cursor-default disabled:opacity-50"
            >
              <Plus className="size-3" aria-hidden />
              {prompt}
            </button>
          ))}
        </div>

        <textarea
          id="study-plan-advisor-comment"
          rows={4}
          maxLength={MAX_ADVISOR_COMMENT_LENGTH}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Share your goals, workload preferences, or questions about specific courses..."
          className={[
            'w-full resize-y rounded-md border border-line bg-surface-page/50 px-3 py-2.5',
            'text-sm leading-relaxed text-ink-primary placeholder:text-ink-subtle',
            'focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15',
          ].join(' ')}
        />
        <p className="text-xs text-ink-muted">Your advisor reviews every semester in the table above together with this note.</p>
      </div>
    </section>
  );
}
