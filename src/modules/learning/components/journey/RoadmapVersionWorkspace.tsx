import { useState } from 'react';
import { CheckCircle, PencilSimple, Path as Route } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { RoadmapVersionKind, RoadmapVersions, StudyRoadmap } from '../../../ai/types/ai-student';
import { RoadmapAdvice, RoadmapOverview, RoadmapTermList } from '../../../ai/components/RoadmapTimeline';
import { RoadmapCustomEditor } from './RoadmapCustomEditor';
import {
  studentPaneClass,
  studentPaneScrollClass,
  studentPrimaryButtonClass,
  studentSecondaryButtonClass,
  studentSegmentClass,
  studentSegmentListClass,
  studentTagClass,
} from '@/shared/components/learning/studentStyles';

const KINDS: { kind: RoadmapVersionKind; label: string; empty: string }[] = [
  {
    kind: 'SYSTEM',
    label: 'System',
    empty: 'Set your goals on the right, then select “Generate roadmap” for a plan built from your curriculum.',
  },
  {
    kind: 'AI',
    label: 'AI',
    empty: 'Select “Improve with AI” on the right. The AI reorders the system plan for your goals.',
  },
  {
    kind: 'CUSTOM',
    label: 'Custom',
    empty: 'Open the system or AI version and select “Customize” to arrange the terms yourself.',
  },
];

export function roadmapOf(versions: RoadmapVersions | undefined, kind: RoadmapVersionKind): StudyRoadmap | null {
  if (!versions) return null;
  return kind === 'SYSTEM' ? versions.system : kind === 'AI' ? versions.ai : versions.custom;
}

interface Props {
  versions: RoadmapVersions | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  viewKind: RoadmapVersionKind;
  onViewKind: (kind: RoadmapVersionKind) => void;
  /** The version being generated right now, shown as a loading state. */
  generatingKind: RoadmapVersionKind | null;
  isSelecting: boolean;
  onUseVersion: (kind: RoadmapVersionKind) => void;
  isSavingCustom: boolean;
  onSaveCustom: (basedOn: RoadmapVersionKind, terms: { semesterCode: string; courseIds: string[] }[]) => Promise<unknown>;
  className?: string;
}

/** Left column of Study Journey: the three roadmap versions, which one is in use, and the custom editor. */
export function RoadmapVersionWorkspace({
  versions,
  isLoading,
  isError,
  onRetry,
  viewKind,
  onViewKind,
  generatingKind,
  isSelecting,
  onUseVersion,
  isSavingCustom,
  onSaveCustom,
  className,
}: Props) {
  const [editingFrom, setEditingFrom] = useState<RoadmapVersionKind | null>(null);
  const roadmap = roadmapOf(versions, viewKind);
  const active = versions?.activeKind ?? null;
  const meta = KINDS.find((k) => k.kind === viewKind) ?? KINDS[0];
  const editingBase = editingFrom ? roadmapOf(versions, editingFrom) : null;
  const generating = generatingKind === viewKind || (generatingKind === 'AI' && viewKind === 'SYSTEM');

  return (
    <section className={cn(studentPaneClass, 'min-h-[28rem]', className)} aria-label="Study roadmap">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-3">
        <div className={studentSegmentListClass} role="tablist" aria-label="Roadmap version">
          {KINDS.map(({ kind, label }) => {
            const exists = !!roadmapOf(versions, kind);
            return (
              <button
                key={kind}
                type="button"
                role="tab"
                aria-selected={viewKind === kind}
                disabled={!!editingFrom}
                onClick={() => onViewKind(kind)}
                className={cn(studentSegmentClass(viewKind === kind), 'gap-1.5', !exists && 'text-ink-subtle')}
              >
                {label}
                {active === kind && (
                  <CheckCircle className="size-3.5 text-brand" weight="fill" aria-label="in use" />
                )}
              </button>
            );
          })}
        </div>

        {roadmap && !editingFrom && !generating && (
          <div className="flex items-center gap-2">
            {active === viewKind ? (
              <span className={cn(studentTagClass, 'bg-brand-soft text-brand-ink ring-1 ring-inset ring-brand/20')}>
                In use
              </span>
            ) : (
              <button
                type="button"
                disabled={isSelecting}
                onClick={() => onUseVersion(viewKind)}
                className={cn(studentPrimaryButtonClass, 'h-8')}
              >
                {isSelecting ? 'Switching…' : 'Use this version'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditingFrom(viewKind)}
              className={cn(studentSecondaryButtonClass, 'h-8')}
            >
              <PencilSimple className="size-4" aria-hidden />
              {viewKind === 'CUSTOM' ? 'Edit' : 'Customize'}
            </button>
          </div>
        )}
      </div>

      {editingFrom && editingBase ? (
        <RoadmapCustomEditor
          key={`${editingFrom}-${editingBase.id}`}
          base={editingBase}
          basedOn={editingFrom}
          isSaving={isSavingCustom}
          onCancel={() => setEditingFrom(null)}
          onSave={async (terms) => {
            await onSaveCustom(editingFrom, terms);
            setEditingFrom(null);
            onViewKind('CUSTOM');
          }}
        />
      ) : isLoading || generating ? (
        <div className="p-5" aria-label="Loading roadmap">
          {generatingKind === 'AI' && (
            <p className="mb-3 text-[13px] text-ink-muted">The AI is reviewing your plan. This can take up to a minute.</p>
          )}
          <div className="h-4 w-48 animate-pulse rounded-md bg-surface-page" />
          <div className="mt-3 h-16 animate-pulse rounded-md bg-surface-page" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-md bg-surface-page" />
            ))}
          </div>
        </div>
      ) : isError ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-10 text-center">
          <p className="text-sm font-semibold text-ink-primary">Unable to load your roadmap</p>
          <button type="button" onClick={onRetry} className={studentSecondaryButtonClass}>
            Try again
          </button>
        </div>
      ) : !roadmap ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-10 text-center">
          <span className="flex size-11 items-center justify-center rounded-md bg-surface-page text-ink-muted ring-1 ring-inset ring-line">
            <Route className="size-5" aria-hidden />
          </span>
          <p className="text-sm font-semibold text-ink-primary">No {meta.label.toLowerCase()} roadmap yet</p>
          <p className="max-w-md text-[13px] text-ink-muted">{meta.empty}</p>
        </div>
      ) : (
        <>
          <div className="shrink-0 border-b border-line-soft p-4">
            <RoadmapOverview roadmap={roadmap} />
            {viewKind === 'AI' && roadmap.modelName && (
              <p className="mt-1 text-[11px] text-ink-subtle">Improved by {roadmap.modelName}</p>
            )}
            {viewKind === 'CUSTOM' && versions?.customBasedOn && (
              <p className="mt-1 text-[11px] text-ink-subtle">
                Edited from the {versions.customBasedOn === 'AI' ? 'AI' : 'system'} version
              </p>
            )}
          </div>
          <div className={cn(studentPaneScrollClass, 'space-y-4 p-4')}>
            <RoadmapAdvice roadmap={roadmap} />
            <RoadmapTermList roadmap={roadmap} />
          </div>
        </>
      )}
    </section>
  );
}
