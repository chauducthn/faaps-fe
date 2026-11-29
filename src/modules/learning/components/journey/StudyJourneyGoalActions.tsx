import { FloppyDisk, Path as Route, Sparkle } from '@phosphor-icons/react';
import { studentPrimaryButtonClass, studentSecondaryButtonClass } from '@/shared/components/learning/studentStyles';

interface Props {
  isSaving: boolean;
  isGeneratingSystem: boolean;
  isGeneratingAi: boolean;
  hasUnsavedChanges: boolean;
  onSave: () => void;
  onGenerateSystem: () => void;
  onGenerateAi: () => void;
}

/** Footer of the goal column: build the roadmap from the goals, let AI improve it, or only save the goals. */
export function StudyJourneyGoalActions({
  isSaving,
  isGeneratingSystem,
  isGeneratingAi,
  hasUnsavedChanges,
  onSave,
  onGenerateSystem,
  onGenerateAi,
}: Props) {
  const busy = isSaving || isGeneratingSystem || isGeneratingAi;

  return (
    <div className="shrink-0 space-y-2 border-t border-line-soft bg-surface-page px-4 py-3">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={busy} onClick={onGenerateSystem} className={studentPrimaryButtonClass}>
          <Route className="size-4" aria-hidden />
          {isGeneratingSystem ? 'Generating…' : 'Generate roadmap'}
        </button>
        <button type="button" disabled={busy} onClick={onGenerateAi} className={studentSecondaryButtonClass}>
          <Sparkle className="size-4 text-brand" weight="fill" aria-hidden />
          {isGeneratingAi ? 'Improving…' : 'Improve with AI'}
        </button>
      </div>
      {isGeneratingAi && (
        <p className="text-xs text-ink-muted" role="status">
          AI is arranging your terms and writing a study guide for each course. This takes 1–3 minutes.
        </p>
      )}
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 text-ink-subtle">
          <span className={hasUnsavedChanges ? 'size-1.5 rounded-full bg-amber-500' : 'size-1.5 rounded-full bg-emerald-500'} aria-hidden />
          {hasUnsavedChanges ? 'Unsaved changes' : 'Goals saved'}
        </span>
        <button
          type="button"
          disabled={busy || !hasUnsavedChanges}
          onClick={onSave}
          className="inline-flex items-center gap-1.5 font-medium text-ink-muted transition-colors hover:text-ink-primary disabled:cursor-default disabled:opacity-50"
        >
          <FloppyDisk className="size-3.5" aria-hidden />
          {isSaving ? 'Saving goals…' : 'Save goals only'}
        </button>
      </div>
    </div>
  );
}
