// Student / Study Journey: the System and AI roadmaps over the whole page. The goals that drive them are set in
// the Goals tab of Curriculum setup (gear in the header, or the Goals button here).
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, PaperPlaneTilt, Target } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { studentAcademicService } from '../../academic/services/studentAcademicService';
import { useSaveCustomRoadmap, useSelectRoadmapVersion } from '../../ai/hooks/mutations/useAiStudentMutations';
import { useRoadmapVersions } from '../../ai/hooks/queries/useAiStudentQueries';
import type { RoadmapVersionKind } from '../../ai/types/ai-student';
import { RoadmapVersionWorkspace, roadmapOf, shownVersion } from '../components/journey/RoadmapVersionWorkspace';
import { SendStudyPlanModal, planStatusMeta } from '../components/journey/SendStudyPlanModal';
import { useJourneyProgress, useJourneyView } from '../hooks/useStudyJourneyGoals';
import { useSetupDrawer } from '../stores/useSetupDrawer';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import {
  studentPrimaryButtonClass,
  studentSecondaryButtonClass,
  studentWorkspaceClass,
} from '@/shared/components/learning/studentStyles';
import { cn } from '@/shared/lib/utils';

export default function StudentCurriculumGoals() {
  const p = useJourneyProgress();
  const versionsQuery = useRoadmapVersions();
  const plansQuery = useQuery({
    queryKey: ['student', 'study-plans'],
    queryFn: studentAcademicService.studyPlans,
    staleTime: 1000 * 30,
  });
  const saveCustomRoadmap = useSaveCustomRoadmap();
  const selectVersion = useSelectRoadmapVersion();
  const viewKind = useJourneyView((s) => s.viewKind);
  const setViewKind = useJourneyView((s) => s.setViewKind);
  const generatingKind = useJourneyView((s) => s.generatingKind);
  const openAt = useSetupDrawer((s) => s.openAt);
  const [sendOpen, setSendOpen] = useState(false);
  const shownKind: RoadmapVersionKind = viewKind ?? versionsQuery.data?.activeKind ?? 'SYSTEM';

  const activeRoadmap = useMemo(() => {
    const tab = shownKind === 'AI' || (shownKind === 'CUSTOM' && versionsQuery.data?.customBasedOn === 'AI') ? 'AI' : 'SYSTEM';
    const resolved = shownVersion(versionsQuery.data, tab);
    return resolved ? roadmapOf(versionsQuery.data, resolved) : null;
  }, [versionsQuery.data, shownKind]);

  const plans = plansQuery.data ?? [];
  const latestReviewed = useMemo(
    () => plans.find((plan) => ['APPROVED', 'NEEDS_REVISION', 'REJECTED'].includes(plan.header.status)) ?? null,
    [plans],
  );
  const reviewedMeta = latestReviewed ? planStatusMeta(latestReviewed.header.status) : null;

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

      {latestReviewed && reviewedMeta && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-xs shadow-2xs">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <StatusPill tone={reviewedMeta.tone}>{reviewedMeta.label}</StatusPill>
            <span className="font-semibold text-ink-primary">
              {latestReviewed.header.semesterCode} study plan (v{latestReviewed.header.version})
            </span>
            {latestReviewed.header.reviewNotes && (
              <span className="truncate text-ink-muted">— {latestReviewed.header.reviewNotes}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSendOpen(true)}
            className="shrink-0 font-semibold text-brand hover:underline"
          >
            View feedback
          </button>
        </div>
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
        onSaveCustom={(basedOn, terms, targetGpa, courseTargetScores) =>
          saveCustomRoadmap.mutateAsync({ basedOn, terms, targetGpa, courseTargetScores })
        }
        progress={{
          currentGpa: p.currentGpa,
          passedCredits: p.passedCredits,
          remainingCredits: p.remainingCredits,
          totalCredits: p.totalCredits,
        }}
        headerAction={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openAt('goals')}
              className={cn(studentSecondaryButtonClass, 'h-9')}
              title="Set your goals and generate a roadmap"
            >
              <Target className="size-4" aria-hidden />
              Goals
            </button>
            <button
              type="button"
              onClick={() => setSendOpen(true)}
              className={cn(studentPrimaryButtonClass, 'h-9')}
              title="Send your study plan to your advisor for review"
            >
              <PaperPlaneTilt className="size-4" aria-hidden />
              Send to advisor
            </button>
          </div>
        }
      />

      <SendStudyPlanModal
        open={sendOpen}
        onClose={() => setSendOpen(false)}
        roadmap={activeRoadmap}
        plans={plans}
      />
    </div>
  );
}
