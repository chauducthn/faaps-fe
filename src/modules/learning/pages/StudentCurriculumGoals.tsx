// Student / Study Journey: the System and AI roadmaps over the whole page. The goals that drive them are set in
// the Goals tab of Curriculum setup (gear in the header, or the Goals button here).
import { Link } from 'react-router';
import { ArrowRight, Target } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useSaveCustomRoadmap, useSelectRoadmapVersion } from '../../ai/hooks/mutations/useAiStudentMutations';
import { useRoadmapVersions } from '../../ai/hooks/queries/useAiStudentQueries';
import type { RoadmapVersionKind } from '../../ai/types/ai-student';
import { RoadmapVersionWorkspace } from '../components/journey/RoadmapVersionWorkspace';
import { useJourneyProgress, useJourneyView } from '../hooks/useStudyJourneyGoals';
import { useSetupDrawer } from '../stores/useSetupDrawer';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { studentSecondaryButtonClass, studentWorkspaceClass } from '@/shared/components/learning/studentStyles';
import { cn } from '@/shared/lib/utils';

export default function StudentCurriculumGoals() {
  const p = useJourneyProgress();
  const versionsQuery = useRoadmapVersions();
  const saveCustomRoadmap = useSaveCustomRoadmap();
  const selectVersion = useSelectRoadmapVersion();
  const viewKind = useJourneyView((s) => s.viewKind);
  const setViewKind = useJourneyView((s) => s.setViewKind);
  const generatingKind = useJourneyView((s) => s.generatingKind);
  const openAt = useSetupDrawer((s) => s.openAt);
  const shownKind: RoadmapVersionKind = viewKind ?? versionsQuery.data?.activeKind ?? 'SYSTEM';

  return (
    <div className={studentWorkspaceClass}>
      {!p.hasTranscript && !p.transcriptQuery.isLoading && (
        <InlineAlert tone="warning" title="Import your transcript first" role="status">
          <span className="flex flex-wrap items-center gap-2">
            Study Journey needs your real grades to calculate your GPA path and graduation timeline.
            <Link
              to="/student/curriculum?drawer=import"
              className="inline-flex h-7 items-center gap-1 rounded-md bg-brand px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-brand-hover"
            >
              Go to Import <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </span>
        </InlineAlert>
      )}

      <RoadmapVersionWorkspace
        className="lg:min-h-0 lg:flex-1"
        versions={versionsQuery.data}
        isLoading={versionsQuery.isLoading}
        isError={versionsQuery.isError}
        onRetry={() => versionsQuery.refetch()}
        viewKind={shownKind}
        onViewKind={setViewKind}
        generatingKind={generatingKind}
        isSelecting={selectVersion.isPending}
        onUseVersion={(kind) =>
          selectVersion.mutate(kind, {
            onSuccess: () => toast.success(`You now follow the ${kind === 'AI' ? 'AI' : kind.toLowerCase()} roadmap.`),
          })
        }
        isSavingCustom={saveCustomRoadmap.isPending}
        onSaveCustom={(basedOn, terms) => saveCustomRoadmap.mutateAsync({ basedOn, terms })}
        progress={{
          currentGpa: p.currentGpa,
          passedCredits: p.passedCredits,
          remainingCredits: p.remainingCredits,
          totalCredits: p.totalCredits,
        }}
        headerAction={
          <button
            type="button"
            onClick={() => openAt('goals')}
            className={cn(studentSecondaryButtonClass, 'h-9')}
            title="Set your goals and generate a roadmap"
          >
            <Target className="size-4" aria-hidden />
            Goals
          </button>
        }
      />
    </div>
  );
}
