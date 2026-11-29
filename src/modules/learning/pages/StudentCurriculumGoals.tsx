import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { studentAcademicService, type StudyJourneyGoal } from '../../academic/services/studentAcademicService';
import {
  useGenerateAiRoadmap,
  useGenerateRoadmap,
  useSaveCustomRoadmap,
  useSelectRoadmapVersion,
} from '../../ai/hooks/mutations/useAiStudentMutations';
import { useRoadmapVersions } from '../../ai/hooks/queries/useAiStudentQueries';
import type { GenerateRoadmapDto, RoadmapOrientation, RoadmapVersionKind } from '../../ai/types/ai-student';
import { ACADEMIC_BLOCK_QUERY_KEY, academicBlockService } from '../../management/services/academic-block.service';
import { buildTranscriptMap, classifyStatus } from '../components/curriculum/curriculumCourseHelpers';
import { StudyJourneyGoalCards } from '../components/journey/StudyJourneyGoalCards';
import { StudyJourneyGoalActions } from '../components/journey/StudyJourneyGoalActions';
import { RoadmapVersionWorkspace } from '../components/journey/RoadmapVersionWorkspace';
import {
  buildGraduationTermOptions,
  computeEffectiveCurrentSem,
  evaluateGpaFeasibility,
  roleSuggestionsForMajor,
} from '../components/journey/studyJourneyHelpers';
import { useMyCurriculumCourses, useMyProfile, useMyProgress, useMyTranscript } from '../hooks/queries/useStudentQueries';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { studentWorkspaceClass, studentWorkspaceGridClass } from '@/shared/components/learning/studentStyles';
import { cn } from '@/shared/lib/utils';

const JOURNEY_GOAL_KEY = ['student', 'study-journey-goal'] as const;

export default function StudentCurriculumGoals() {
  const queryClient = useQueryClient();
  const profile = useMyProfile();
  const progress = useMyProgress();
  const coursesQuery = useMyCurriculumCourses();
  const transcriptQuery = useMyTranscript();
  const equivalentsQuery = useQuery({
    queryKey: ['student', 'curriculum-equivalents'],
    queryFn: studentAcademicService.curriculumEquivalents,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const semestersQuery = useQuery({
    queryKey: ['student', 'semesters'],
    queryFn: studentAcademicService.semesters,
    staleTime: 5 * 60_000,
  });
  const savedGoalQuery = useQuery({
    queryKey: JOURNEY_GOAL_KEY,
    queryFn: studentAcademicService.studyJourneyGoal,
    staleTime: 60_000,
    retry: false,
  });

  const versionsQuery = useRoadmapVersions();
  const generateRoadmap = useGenerateRoadmap();
  const generateAiRoadmap = useGenerateAiRoadmap();
  const saveCustomRoadmap = useSaveCustomRoadmap();
  const selectVersion = useSelectRoadmapVersion();
  const [viewKind, setViewKind] = useState<RoadmapVersionKind | null>(null);
  const shownKind: RoadmapVersionKind = viewKind ?? versionsQuery.data?.activeKind ?? 'SYSTEM';
  const saveGoalMutation = useMutation({
    mutationFn: studentAcademicService.saveStudyJourneyGoal,
    onSuccess: (next) => queryClient.setQueryData(JOURNEY_GOAL_KEY, next),
    onError: () => toast.error('Could not save your Study Journey goals.'),
  });

  const rawCourses = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data]);
  const transcriptByCode = useMemo(
    () => buildTranscriptMap(transcriptQuery.data, equivalentsQuery.data),
    [transcriptQuery.data, equivalentsQuery.data],
  );
  const effectiveCurrentSem = useMemo(
    () => computeEffectiveCurrentSem(rawCourses, transcriptByCode, profile.data?.currentSemester),
    [rawCourses, transcriptByCode, profile.data?.currentSemester],
  );
  const blockConfigQuery = useQuery({
    queryKey: [...ACADEMIC_BLOCK_QUERY_KEY, 'student'],
    queryFn: academicBlockService.getStudentConfig,
    staleTime: 5 * 60_000,
  });
  const totalCredits = useMemo(() => rawCourses.reduce((s, c) => s + c.credits, 0), [rawCourses]);
  const { passedCredits, studyingCredits } = useMemo(() => {
    let passed = 0;
    let studying = 0;
    for (const c of rawCourses) {
      const kind = classifyStatus(transcriptByCode.get(c.code.trim().toUpperCase()));
      if (kind === 'PASSED') passed += c.credits;
      else if (kind === 'IN_PROGRESS') studying += c.credits;
    }
    return { passedCredits: passed, studyingCredits: studying };
  }, [rawCourses, transcriptByCode]);
  const remainingCredits = Math.max(0, totalCredits - passedCredits);
  const maxCreditsPerTerm = blockConfigQuery.data?.limits.maxCreditsPerSemester ?? 21;
  const termOptions = useMemo(
    () =>
      buildGraduationTermOptions({
        transcriptByCode,
        effectiveCurrentSem,
        plannableCredits: remainingCredits - studyingCredits,
        maxCreditsPerTerm,
      }),
    [transcriptByCode, effectiveCurrentSem, remainingCredits, studyingCredits, maxCreditsPerTerm],
  );
  const recommendedTerm = useMemo(
    () => termOptions.find((t) => t.recommended) ?? termOptions[0] ?? null,
    [termOptions],
  );

  const [selectedTermCode, setSelectedTermCode] = useState<string>('');
  const [orientation, setOrientation] = useState<RoadmapOrientation>('JOB');
  const [targetJobRole, setTargetJobRole] = useState<string>('');
  const [targetGpa, setTargetGpa] = useState<number>(8.0);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (hydrated || !savedGoalQuery.isFetched) return;
    const saved = savedGoalQuery.data;
    if (saved?.expectedGraduationTerm) setSelectedTermCode(saved.expectedGraduationTerm);
    else if (recommendedTerm) setSelectedTermCode(recommendedTerm.code);
    if (saved?.careerOrientation) setOrientation(saved.careerOrientation);
    if (saved?.targetJobRole) setTargetJobRole(saved.targetJobRole);
    if (saved?.targetGpa != null) setTargetGpa(saved.targetGpa);
    setHydrated(true);
  }, [hydrated, savedGoalQuery.isFetched, savedGoalQuery.data, recommendedTerm]);

  const activeTermCode = selectedTermCode || recommendedTerm?.code || '';
  const selectedTerm = useMemo(
    () => termOptions.find((t) => t.code === activeTermCode) ?? recommendedTerm,
    [termOptions, activeTermCode, recommendedTerm],
  );

  const currentGpa = progress.data?.currentGpa ?? profile.data?.currentGpa ?? null;
  const feasibility = useMemo(
    () => evaluateGpaFeasibility(currentGpa, passedCredits, remainingCredits, targetGpa),
    [currentGpa, passedCredits, remainingCredits, targetGpa],
  );
  const roleOptions = useMemo(() => roleSuggestionsForMajor(profile.data?.majorCode), [profile.data?.majorCode]);
  const hasTranscript = (transcriptQuery.data?.length ?? 0) > 0;

  const buildPayload = (): StudyJourneyGoal => {
    const matchedSem = (semestersQuery.data ?? []).find(
      (s) => s.code.trim().toUpperCase() === activeTermCode.trim().toUpperCase(),
    );
    return {
      expectedGraduationTerm: activeTermCode || null,
      expectedGraduationSemesterId: matchedSem?.id ?? null,
      careerOrientation: orientation,
      targetJobRole: targetJobRole.trim() || null,
      targetGpa: Math.round(targetGpa * 10) / 10,
    };
  };

  const hasUnsavedChanges = useMemo(() => {
    const s = savedGoalQuery.data;
    if (!s) return true;
    return (
      (s.expectedGraduationTerm ?? '') !== activeTermCode ||
      s.careerOrientation !== orientation ||
      (s.targetJobRole ?? '') !== targetJobRole.trim() ||
      (s.targetGpa ?? 8.0) !== Math.round(targetGpa * 10) / 10
    );
  }, [savedGoalQuery.data, activeTermCode, orientation, targetJobRole, targetGpa]);

  const handleSave = () => {
    saveGoalMutation.mutate(buildPayload(), { onSuccess: () => toast.success('Study Journey goals saved.') });
  };

  const roadmapBody = (payload: StudyJourneyGoal): GenerateRoadmapDto => {
    const termsLeft = Math.max(1, selectedTerm?.termsFromNow ?? 1);
    const maxCredits = Math.max(12, Math.min(24, Math.ceil(remainingCredits / termsLeft) || 18));
    return {
      goal: payload.targetJobRole ?? undefined,
      orientation: payload.careerOrientation,
      expectedGraduationSemesterId: payload.expectedGraduationSemesterId ?? undefined,
      targetGpa: payload.targetGpa ?? undefined,
      maxCreditsPerSemester: maxCredits,
    };
  };

  /** Saves the goals, then builds the system roadmap from them. */
  const handleGenerateSystem = () => {
    const payload = buildPayload();
    if (hasUnsavedChanges) saveGoalMutation.mutate(payload);
    generateRoadmap.mutate(roadmapBody(payload), { onSuccess: () => setViewKind('SYSTEM') });
  };

  /** Saves the goals, rebuilds the system roadmap and asks the AI to improve it. */
  const handleGenerateAi = () => {
    const payload = buildPayload();
    if (hasUnsavedChanges) saveGoalMutation.mutate(payload);
    setViewKind('AI');
    generateAiRoadmap.mutate(roadmapBody(payload));
  };

  const generatingKind: RoadmapVersionKind | null = generateAiRoadmap.isPending
    ? 'AI'
    : generateRoadmap.isPending
      ? 'SYSTEM'
      : null;

  return (
    <div className={studentWorkspaceClass}>
      {!hasTranscript && !transcriptQuery.isLoading && (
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

      <div className={cn(studentWorkspaceGridClass, 'lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[minmax(0,1fr)]')}>
        <RoadmapVersionWorkspace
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
          progress={{ currentGpa, passedCredits, remainingCredits, totalCredits }}
        />
        <StudyJourneyGoalCards
          termOptions={termOptions}
          recommendedTerm={recommendedTerm}
          activeTermCode={activeTermCode}
          remainingCredits={remainingCredits}
          passedCredits={passedCredits}
          totalCredits={totalCredits}
          currentGpa={currentGpa}
          feasibility={feasibility}
          orientation={orientation}
          targetJobRole={targetJobRole}
          roleOptions={roleOptions}
          targetGpa={targetGpa}
          onSelectTerm={setSelectedTermCode}
          onSelectOrientation={setOrientation}
          onChangeRole={setTargetJobRole}
          onChangeGpa={setTargetGpa}
          footer={
            <StudyJourneyGoalActions
              isSaving={saveGoalMutation.isPending}
              isGeneratingSystem={generateRoadmap.isPending}
              isGeneratingAi={generateAiRoadmap.isPending}
              hasUnsavedChanges={hasUnsavedChanges}
              onSave={handleSave}
              onGenerateSystem={handleGenerateSystem}
              onGenerateAi={handleGenerateAi}
            />
          }
        />
      </div>
    </div>
  );
}
