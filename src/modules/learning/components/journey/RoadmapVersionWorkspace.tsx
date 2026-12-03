import { useState, type ReactNode } from 'react';
import { PencilSimple, Path as Route } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { RoadmapVersionKind, RoadmapVersions, StudyRoadmap } from '../../../ai/types/ai-student';
import { RoadmapJourneyBoard } from '../../../ai/components/RoadmapJourneyBoard';
import { RoadmapOverview, type JourneyProgress } from '../../../ai/components/RoadmapTimeline';
import { RoadmapCustomEditor } from './RoadmapCustomEditor';
import {
  studentPaneClass,
  studentSecondaryButtonClass,
  studentSegmentClass,
  studentSegmentListClass,
} from '@/shared/components/learning/studentStyles';

/** The tabs the student sees. A custom plan is shown inside the tab it was edited from. */
type TabKind = 'SYSTEM' | 'AI';

const TABS: { kind: TabKind; label: string; empty: string }[] = [
  {
    kind: 'SYSTEM',
    label: 'System',
    empty: 'Open Goals, set your goals, then select “Generate roadmap” for a plan built from your curriculum.',
  },
  {
    kind: 'AI',
    label: 'AI',
    empty: 'Open Goals and select “Improve with AI”. The AI reorders the system plan for your goals.',
  },
];

export function roadmapOf(versions: RoadmapVersions | undefined, kind: RoadmapVersionKind): StudyRoadmap | null {
  if (!versions) return null;
  return kind === 'SYSTEM' ? versions.system : kind === 'AI' ? versions.ai : versions.custom;
}

/** The tab a custom plan belongs to. */
function customTab(versions: RoadmapVersions | undefined): TabKind {
  return versions?.customBasedOn === 'AI' ? 'AI' : 'SYSTEM';
}

/**
 * What a tab shows: the student's own edit of that version when it is newer than the version itself (a fresh
 * generate replaces an older edit), else the version.
 */
export function shownVersion(versions: RoadmapVersions | undefined, tab: TabKind): RoadmapVersionKind | null {
  const base = roadmapOf(versions, tab);
  const custom = versions?.custom ?? null;
  if (custom && customTab(versions) === tab && (!base || custom.generatedAt >= base.generatedAt)) return 'CUSTOM';
  return base ? tab : null;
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
  onSaveCustom: (
    basedOn: RoadmapVersionKind,
    terms: { semesterCode: string; courseIds: string[] }[],
    targetGpa?: number | null,
    courseTargetScores?: Record<string, number>,
  ) => Promise<unknown>;
  className?: string;
  /** Live GPA and credits, shown in the plan stats. */
  progress?: JourneyProgress;
  /** Always shown at the end of the header row (the Goals button). */
  headerAction?: ReactNode;
}

/** Left column of Study Journey: the System and AI journeys, which one the student follows, and the editor. */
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
  progress,
  headerAction,
}: Props) {
  const [editingFrom, setEditingFrom] = useState<RoadmapVersionKind | null>(null);
  const [editPreview, setEditPreview] = useState<StudyRoadmap | null>(null);
  const tab: TabKind = viewKind === 'CUSTOM' ? customTab(versions) : viewKind;
  const shownKind = shownVersion(versions, tab);
  const roadmap = shownKind ? roadmapOf(versions, shownKind) : null;
  const meta = TABS.find((t) => t.kind === tab) ?? TABS[0];
  const editingBase = editingFrom ? roadmapOf(versions, editingFrom) : null;
  const generating = generatingKind === tab || (generatingKind === 'AI' && tab === 'SYSTEM');

  const active = versions?.activeKind ?? null;
  const inUse = !!shownKind && active === shownKind;
  const otherTab: TabKind = tab === 'SYSTEM' ? 'AI' : 'SYSTEM';
  const otherKind = shownVersion(versions, otherTab);

  const versionTabs = (
    <div className={studentSegmentListClass} role="tablist" aria-label="Roadmap version">
      {TABS.map(({ kind, label }) => {
        const exists = !!shownVersion(versions, kind);
        return (
          <button
            key={kind}
            type="button"
            role="tab"
            aria-selected={tab === kind}
            disabled={!!editingFrom}
            onClick={() => onViewKind(kind)}
            className={cn(studentSegmentClass(tab === kind), !exists && 'text-ink-subtle')}
          >
            {label}
          </button>
        );
      })}
    </div>
  );

  const controls = (
    <div className="flex items-center gap-2">
      {shownKind && !generating && (
        <>
      <label
        className={cn(
          'inline-flex h-9 items-center gap-2 rounded-md border border-line bg-white px-2.5 text-xs font-semibold text-ink-secondary',
          (isSelecting || (inUse && !otherKind)) && 'opacity-60',
        )}
        title={
          inUse
            ? otherKind
              ? `You follow this journey. Turn it off to follow the ${otherTab === 'AI' ? 'AI' : 'system'} one.`
              : 'You follow this journey.'
            : 'Follow this journey'
        }
      >
        <button
          type="button"
          role="switch"
          aria-checked={inUse}
          aria-label="Use this journey"
          disabled={isSelecting || (inUse && !otherKind)}
          onClick={() => {
            if (!inUse) onUseVersion(shownKind);
            else if (otherKind) onUseVersion(otherKind);
          }}
          className={cn(
            'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
            inUse ? 'bg-brand' : 'bg-line',
          )}
        >
          <span
            className={cn(
              'inline-block size-4 rounded-full bg-white shadow-2xs transition-transform',
              inUse ? 'translate-x-[18px]' : 'translate-x-0.5',
            )}
          />
        </button>
        Use journey
      </label>
      <button type="button" onClick={() => setEditingFrom(shownKind)} className={cn(studentSecondaryButtonClass, 'h-9')}>
        <PencilSimple className="size-4" aria-hidden />
        Customize
      </button>
        </>
      )}
      {headerAction}
    </div>
  );

  const source =
    shownKind === 'CUSTOM'
      ? `Your edit of ${tab === 'AI' ? 'AI' : 'system'}`
      : shownKind === 'AI' && roadmap?.modelName
        ? `AI · ${roadmap.modelName}`
        : null;

  let body: ReactNode;
  if (isLoading || generating) {
    body = (
      <div className="p-5" aria-label="Loading roadmap">
        {generatingKind === 'AI' && (
          <p className="mb-3 text-[13px] text-ink-muted">The AI is reviewing your plan. This can take up to a minute.</p>
        )}
        <div className="h-14 animate-pulse rounded-md bg-surface-page" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-md bg-surface-page" />
          ))}
        </div>
      </div>
    );
  } else if (isError) {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-10 text-center">
        <p className="text-sm font-semibold text-ink-primary">Unable to load your roadmap</p>
        <button type="button" onClick={onRetry} className={studentSecondaryButtonClass}>
          Try again
        </button>
      </div>
    );
  } else {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-10 text-center">
        <span className="flex size-11 items-center justify-center rounded-md bg-surface-page text-ink-muted ring-1 ring-inset ring-line">
          <Route className="size-5" aria-hidden />
        </span>
        <p className="text-sm font-semibold text-ink-primary">No {meta.label.toLowerCase()} roadmap yet</p>
        <p className="max-w-md text-[13px] text-ink-muted">{meta.empty}</p>
      </div>
    );
  }

  const overviewRoadmap = editingFrom ? (editPreview ?? editingBase) : roadmap;
  const showOverview = !!overviewRoadmap && !isLoading && !generating;
  return (
    <div className={cn('flex min-h-0 flex-col gap-4', className)}>
    {showOverview && overviewRoadmap && (
      <RoadmapOverview
        roadmap={overviewRoadmap}
        source={editingFrom ? 'Customizing plan' : source}
        progress={progress}
      />
    )}
    <section className={cn(studentPaneClass, 'min-h-[28rem] lg:flex-1')} aria-label="Study roadmap">
      {editingFrom && editingBase ? (
        <RoadmapCustomEditor
          key={`${editingFrom}-${editingBase.id}`}
          base={editingBase}
          basedOn={editingFrom}
          isSaving={isSavingCustom}
          leading={versionTabs}
          progress={progress}
          onPreviewChange={setEditPreview}
          onCancel={() => {
            setEditingFrom(null);
            setEditPreview(null);
          }}
          onSave={async (terms, targetGpa, courseTargetScores) => {
            await onSaveCustom(editingFrom, terms, targetGpa, courseTargetScores);
            setEditingFrom(null);
            setEditPreview(null);
            onViewKind(tab);
          }}
        />
      ) : roadmap && !isLoading && !generating ? (
        <RoadmapJourneyBoard
          roadmap={roadmap}
          leading={versionTabs}
          trailing={controls}
        />
      ) : (
        <>
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
            {versionTabs}
            {headerAction}
          </div>
          {body}
        </>
      )}
    </section>
    </div>
  );
}
