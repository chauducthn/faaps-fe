// Study Journey goals and progress, shared by the Study Journey page (progress figures, roadmap view) and the
// Goals tab of Curriculum setup (the goal form and the Generate / Improve with AI actions).
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { create } from 'zustand';
import { studentAcademicService, type StudyJourneyGoal } from '../../academic/services/studentAcademicService';
import { useGenerateAiRoadmap, useGenerateRoadmap } from '../../ai/hooks/mutations/useAiStudentMutations';
import type { GenerateRoadmapDto, RoadmapOrientation, RoadmapVersionKind } from '../../ai/types/ai-student';
import { ACADEMIC_BLOCK_QUERY_KEY, academicBlockService } from '../../management/services/academic-block.service';
import { buildTranscriptMap, classifyStatus } from '../components/curriculum/curriculumCourseHelpers';
import {
  buildGraduationTermOptions,
  computeEffectiveCurrentSem,
  evaluateGpaFeasibility,
  roleSuggestionsForMajor,
} from '../components/journey/studyJourneyHelpers';
import { useMyCurriculumCourses, useMyProfile, useMyProgress, useMyTranscript } from './queries/useStudentQueries';

const JOURNEY_GOAL_KEY = ['student', 'study-journey-goal'] as const;

/**
 * Which roadmap the Study Journey page shows and which one is being generated. Generation is started from the
 * Goals tab of Curriculum setup, so the page learns about it here.
 */
interface JourneyViewState {
  viewKind: RoadmapVersionKind | null;
  generatingKind: RoadmapVersionKind | null;
  setViewKind: (kind: RoadmapVersionKind | null) => void;
  setGeneratingKind: (kind: RoadmapVersionKind | null) => void;
}

export const useJourneyView = create<JourneyViewState>((set) => ({
  viewKind: null,
  generatingKind: null,
  setViewKind: (viewKind) => set({ viewKind }),
  setGeneratingKind: (generatingKind) => set({ generatingKind }),
}));

/** Where the student stands: credits, GPA and the graduation terms that are still reachable. */
export function useJourneyProgress() {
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
  const blockConfigQuery = useQuery({
    queryKey: [...ACADEMIC_BLOCK_QUERY_KEY, 'student'],
    queryFn: academicBlockService.getStudentConfig,
    staleTime: 5 * 60_000,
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

  return {
    profile,
    transcriptQuery,
    currentGpa: progress.data?.currentGpa ?? profile.data?.currentGpa ?? null,
    totalCredits,
    passedCredits,
    studyingCredits,
    remainingCredits,
    termOptions,
    recommendedTerm,
    hasTranscript: (transcriptQuery.data?.length ?? 0) > 0,
  };
}

/** The goal form (graduation term, orientation, role, target GPA) and the roadmap actions built on it. */
export function useStudyJourneyGoals() {
  const queryClient = useQueryClient();
  const p = useJourneyProgress();
  const setViewKind = useJourneyView((s) => s.setViewKind);
  const setGeneratingKind = useJourneyView((s) => s.setGeneratingKind);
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
  const generateRoadmap = useGenerateRoadmap();
  const generateAiRoadmap = useGenerateAiRoadmap();
  const saveGoalMutation = useMutation({
    mutationFn: studentAcademicService.saveStudyJourneyGoal,
    onSuccess: (next) => queryClient.setQueryData(JOURNEY_GOAL_KEY, next),
    onError: () => toast.error('Could not save your Study Journey goals.'),
  });

  const [selectedTermCode, setSelectedTermCode] = useState<string>('');
  const [orientation, setOrientation] = useState<RoadmapOrientation>('JOB');
  const [targetJobRole, setTargetJobRole] = useState<string>('');
  const [targetGpa, setTargetGpa] = useState<number>(8.0);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (hydrated || !savedGoalQuery.isFetched) return;
    const saved = savedGoalQuery.data;
    if (saved?.expectedGraduationTerm) setSelectedTermCode(saved.expectedGraduationTerm);
    else if (p.recommendedTerm) setSelectedTermCode(p.recommendedTerm.code);
    if (saved?.careerOrientation) setOrientation(saved.careerOrientation);
    if (saved?.targetJobRole) setTargetJobRole(saved.targetJobRole);
    if (saved?.targetGpa != null) setTargetGpa(saved.targetGpa);
    setHydrated(true);
  }, [hydrated, savedGoalQuery.isFetched, savedGoalQuery.data, p.recommendedTerm]);

  const activeTermCode = selectedTermCode || p.recommendedTerm?.code || '';
  const selectedTerm = useMemo(
    () => p.termOptions.find((t) => t.code === activeTermCode) ?? p.recommendedTerm,
    [p.termOptions, activeTermCode, p.recommendedTerm],
  );
  const feasibility = useMemo(
    () => evaluateGpaFeasibility(p.currentGpa, p.passedCredits, p.remainingCredits, targetGpa),
    [p.currentGpa, p.passedCredits, p.remainingCredits, targetGpa],
  );
  const roleOptions = useMemo(() => roleSuggestionsForMajor(p.profile.data?.majorCode), [p.profile.data?.majorCode]);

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

  const roadmapBody = (payload: StudyJourneyGoal): GenerateRoadmapDto => {
    const termsLeft = Math.max(1, selectedTerm?.termsFromNow ?? 1);
    const maxCredits = Math.max(12, Math.min(24, Math.ceil(p.remainingCredits / termsLeft) || 18));
    return {
      goal: payload.targetJobRole ?? undefined,
      orientation: payload.careerOrientation,
      expectedGraduationSemesterId: payload.expectedGraduationSemesterId ?? undefined,
      targetGpa: payload.targetGpa ?? undefined,
      maxCreditsPerSemester: maxCredits,
    };
  };

  const save = () => {
    saveGoalMutation.mutate(buildPayload(), { onSuccess: () => toast.success('Study Journey goals saved.') });
  };

  /** Saves the goals, then builds the system roadmap from them. */
  const generateSystem = () => {
    const payload = buildPayload();
    if (hasUnsavedChanges) saveGoalMutation.mutate(payload);
    setGeneratingKind('SYSTEM');
    // A promise, not mutate() callbacks: those are dropped if the drawer closes before the roadmap is ready.
    generateRoadmap
      .mutateAsync(roadmapBody(payload))
      .then(() => setViewKind('SYSTEM'))
      .catch(() => undefined)
      .finally(() => setGeneratingKind(null));
  };

  /** Saves the goals, rebuilds the system roadmap and asks the AI to improve it. */
  const generateAi = () => {
    const payload = buildPayload();
    if (hasUnsavedChanges) saveGoalMutation.mutate(payload);
    setViewKind('AI');
    setGeneratingKind('AI');
    generateAiRoadmap
      .mutateAsync(roadmapBody(payload))
      .catch(() => undefined)
      .finally(() => setGeneratingKind(null));
  };

  return {
    ...p,
    activeTermCode,
    feasibility,
    orientation,
    targetJobRole,
    roleOptions,
    targetGpa,
    setSelectedTermCode,
    setOrientation,
    setTargetJobRole,
    setTargetGpa,
    hasUnsavedChanges,
    isSaving: saveGoalMutation.isPending,
    isGeneratingSystem: generateRoadmap.isPending,
    isGeneratingAi: generateAiRoadmap.isPending,
    save,
    generateSystem,
    generateAi,
  };
}
