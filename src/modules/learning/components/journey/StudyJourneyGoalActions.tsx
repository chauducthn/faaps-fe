import { CheckCircle, FloppyDisk, Path as Route, Sparkle, WarningCircle } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { GpaFeasibility, GraduationTermOption } from './studyJourneyHelpers';
import {
  studentPrimaryButtonClass,
  studentProgressFillClass,
  studentProgressTrackClass,
  studentSecondaryButtonClass,
  studentTagClass,
} from '@/shared/components/learning/studentStyles';

interface Props {
  passedCredits: number;
  totalCredits: number;
  selectedTerm: GraduationTermOption | null;
  feasibility: GpaFeasibility;
  isSaving: boolean;
  isGeneratingSystem: boolean;
  isGeneratingAi: boolean;
  hasUnsavedChanges: boolean;
  onSave: () => void;
  onGenerateSystem: () => void;
  onGenerateAi: () => void;
}

/** Footer of the goal column: where the student stands, then save / generate / improve with AI. */
export function StudyJourneyGoalActions({
  passedCredits,
  totalCredits,
  selectedTerm,
  feasibility,
  isSaving,
  isGeneratingSystem,
  isGeneratingAi,
  hasUnsavedChanges,
  onSave,
  onGenerateSystem,
  onGenerateAi,
}: Props) {
  const remainingCredits = Math.max(0, totalCredits - passedCredits);
  const progressPct = totalCredits > 0 ? Math.min(100, Math.round((passedCredits / totalCredits) * 100)) : 0;
  const termsLeft = Math.max(1, selectedTerm?.termsFromNow ?? 1);
  const avgCrPerTerm = remainingCredits > 0 ? Math.ceil(remainingCredits / termsLeft) : 0;
  const pace =
    avgCrPerTerm > 21
      ? { label: 'Overload', cls: 'bg-red-50 text-red-700 ring-red-600/15' }
      : avgCrPerTerm > 18
        ? { label: 'Heavy pace', cls: 'bg-amber-50 text-amber-700 ring-amber-600/15' }
        : { label: 'Comfortable', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15' };
  const feasTone =
    feasibility.status === 'UNREALISTIC'
      ? 'text-red-700'
      : feasibility.status === 'AMBITIOUS'
        ? 'text-amber-700'
        : 'text-emerald-700';
  const busy = isSaving || isGeneratingSystem || isGeneratingAi;

  return (
    <div className="shrink-0 space-y-3 border-t border-line-soft bg-surface-page px-4 py-3">
      <div>
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="font-medium text-ink-muted">
            {passedCredits}/{totalCredits} cr done
            {selectedTerm && (
              <>
                {' '}· ~{avgCrPerTerm} cr/term to {selectedTerm.code}
              </>
            )}
          </span>
          <span className={cn(studentTagClass, 'ring-1 ring-inset', pace.cls)}>{pace.label}</span>
        </div>
        <div className={cn(studentProgressTrackClass, 'mt-1.5')}>
          <div className={studentProgressFillClass} style={{ width: `${progressPct}%` }} />
        </div>
        <p className={cn('mt-2 flex items-start gap-1.5 text-xs font-medium leading-snug', feasTone)}>
          {feasibility.status === 'UNREALISTIC' ? (
            <WarningCircle className="mt-0.5 size-3.5 shrink-0" weight="fill" aria-hidden />
          ) : (
            <CheckCircle className="mt-0.5 size-3.5 shrink-0" weight="fill" aria-hidden />
          )}
          <span>{feasibility.message}</span>
        </p>
      </div>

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
      <button
        type="button"
        disabled={busy || !hasUnsavedChanges}
        onClick={onSave}
        className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary disabled:cursor-default disabled:opacity-60"
      >
        <FloppyDisk className="size-3.5" aria-hidden />
        {isSaving ? 'Saving goals…' : hasUnsavedChanges ? 'Save goals only' : 'Goals saved'}
      </button>
    </div>
  );
}
