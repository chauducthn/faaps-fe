import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { studentAcademicService } from '../../../academic/services/studentAcademicService';
import { ACADEMIC_BLOCK_QUERY_KEY, academicBlockService } from '../../../management/services/academic-block.service';
import { useMyCurriculum, useMyCurriculumCourses, useMyProfile, useMyProgress, useMyTranscript } from '../../hooks/queries/useStudentQueries';
import { advanceSemCode, computeEffectiveCurrentSem } from '../journey/studyJourneyHelpers';
import { planSemesterBlocks } from './curriculumBlockPlanner';
import { buildAttemptHistoryMap, buildCurriculumCourseDetail, buildTermTabs, buildTranscriptMap, classifyStatus } from './curriculumCourseHelpers';
import { buildPoolCourseCodes, DRAFT_TAB_ID } from './curriculumDraftHelpers';
import { buildJourneyTabs } from './curriculumJourneyBuilder';
import { useCurriculumSchedule } from './useCurriculumSchedule';

/** The strip's "All" tab: every term in one scroll, grouped by term. */
export const ALL_TAB_ID = '__all__';

export function useCurriculumWorkspaceData(rightPanelMode: 'info' | 'pool') {
  const profile = useMyProfile();
  const progress = useMyProgress();
  const curriculum = useMyCurriculum();
  const coursesQuery = useMyCurriculumCourses();
  const transcriptQuery = useMyTranscript();
  const blockConfigQuery = useQuery({
    queryKey: [...ACADEMIC_BLOCK_QUERY_KEY, 'student'],
    queryFn: academicBlockService.getStudentConfig,
    staleTime: 5 * 60_000,
  });
  const equivalentsQuery = useQuery({
    queryKey: ['student', 'curriculum-equivalents'],
    queryFn: studentAcademicService.curriculumEquivalents,
    staleTime: 5 * 60_000,
    retry: false,
  });

  // Curriculum Courses and Study Journey both open on My Journey, at the Draft (the term being planned).
  const [viewMode, setViewMode] = useState<'curriculum' | 'journey'>('journey');
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const rawCourses = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data]);
  const transcriptByCode = useMemo(() => buildTranscriptMap(transcriptQuery.data, equivalentsQuery.data), [transcriptQuery.data, equivalentsQuery.data]);
  const attemptHistoryByCode = useMemo(() => buildAttemptHistoryMap(transcriptQuery.data, equivalentsQuery.data), [transcriptQuery.data, equivalentsQuery.data]);
  const effectiveCurrentSem = useMemo(
    () => computeEffectiveCurrentSem(rawCourses, transcriptByCode, profile.data?.currentSemester),
    [rawCourses, transcriptByCode, profile.data?.currentSemester],
  );
  const schedule = useCurriculumSchedule(rawCourses, blockConfigQuery.data, transcriptByCode, effectiveCurrentSem);
  const allCourses = schedule.effectiveCourses;
  const curriculumCodes = useMemo(() => new Set(allCourses.map((c) => c.code.trim().toUpperCase())), [allCourses]);
  const draftCourseCodes = useMemo(() => new Set(schedule.draftCourses.map((c) => c.code.trim().toUpperCase())), [schedule.draftCourses]);
  const poolCourseCodes = useMemo(
    () => buildPoolCourseCodes(allCourses, transcriptByCode, effectiveCurrentSem, draftCourseCodes, schedule.placements),
    [allCourses, transcriptByCode, effectiveCurrentSem, draftCourseCodes, schedule.placements],
  );
  const curriculumTabs = useMemo(() => buildTermTabs(allCourses, transcriptByCode, schedule.prepCount), [allCourses, transcriptByCode, schedule.prepCount]);
  const termTabs = useMemo(
    () => (viewMode === 'journey' ? buildJourneyTabs(allCourses, transcriptByCode, schedule.draftTab, poolCourseCodes, effectiveCurrentSem) : curriculumTabs),
    [viewMode, allCourses, transcriptByCode, schedule.draftTab, poolCourseCodes, effectiveCurrentSem, curriculumTabs],
  );

  useEffect(() => {
    if (rightPanelMode === 'pool' && viewMode !== 'journey') {
      setViewMode('journey');
      setActiveTabId(DRAFT_TAB_ID);
    }
  }, [rightPanelMode, viewMode]);

  useEffect(() => {
    if (activeTabId === ALL_TAB_ID) return;
    if (termTabs.length === 0 || (activeTabId !== null && termTabs.some((t) => t.id === activeTabId))) return;
    const draft = termTabs.find((t) => t.id === DRAFT_TAB_ID);
    const preferred = profile.data?.currentSemester;
    const prefTab = preferred != null && preferred > 0 ? termTabs.find((t) => t.sem === preferred) : null;
    setActiveTabId(draft?.id ?? prefTab?.id ?? termTabs.find((t) => t.sem === 1)?.id ?? termTabs[0].id);
  }, [termTabs, activeTabId, profile.data?.currentSemester]);

  const isAllTerms = activeTabId === ALL_TAB_ID;
  const currentTab = useMemo(
    () => (isAllTerms ? null : termTabs.find((t) => t.id === activeTabId) ?? termTabs[0] ?? null),
    [termTabs, activeTabId, isAllTerms],
  );
  /**
   * The strip's three slides. My Journey: finished calendar terms / the term in progress plus the Draft / the
   * plan terms ahead. Curriculum: semesters before, at and after the student's current one.
   */
  const termGroups = useMemo(() => {
    const groups: { past: typeof termTabs; now: typeof termTabs; future: typeof termTabs } = { past: [], now: [], future: [] };
    for (const t of termTabs) {
      if (viewMode === 'journey') {
        if (t.sem === 99) groups.now.push(t);
        else if (t.id.startsWith('real-')) {
          const studying = t.courses.some(
            (c) => classifyStatus(transcriptByCode.get(c.code.trim().toUpperCase())) === 'IN_PROGRESS',
          );
          (studying ? groups.now : groups.past).push(t);
        } else groups.future.push(t);
      } else if (t.sem < effectiveCurrentSem) groups.past.push(t);
      else if (t.sem === effectiveCurrentSem) groups.now.push(t);
      else groups.future.push(t);
    }
    return groups;
  }, [termTabs, viewMode, transcriptByCode, effectiveCurrentSem]);

  /** The term the strip opens on: the one being studied (or the Draft), else the current semester. */
  const nowTabId = termGroups.now[0]?.id ?? termGroups.future[0]?.id ?? termTabs[termTabs.length - 1]?.id;

  /**
   * Short time labels for the strip (FA2026 -> FA26). In My Journey the plan terms after the Draft get the next
   * calendar codes; Curriculum semesters are not dated, so they keep "Sem N".
   */
  const termTimeLabels = useMemo(() => {
    const map = new Map<string, { short: string; note?: string }>();
    let last: string | null = null;
    for (const t of termTabs) {
      const m = /(SP|SU|FA)(\d{4})/i.exec(t.label);
      let code = m ? `${m[1].toUpperCase()}${m[2]}` : null;
      if (!code && viewMode === 'journey' && last) code = advanceSemCode(last, 1);
      if (!code) {
        map.set(t.id, { short: t.label });
        continue;
      }
      last = code;
      map.set(t.id, {
        short: `${code.slice(0, 2)}${code.slice(4)}`,
        note: t.sem === 99 ? 'Draft' : /OJT/i.test(t.label) ? 'OJT' : t.id.startsWith('real-') ? undefined : 'Plan',
      });
    }
    return map;
  }, [termTabs, viewMode]);

  /** Failed courses per term tab, for the red dot on the strip. */
  const failedByTabId = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of termTabs) {
      const failed = t.courses.filter((c) => classifyStatus(transcriptByCode.get(c.code.trim().toUpperCase())) === 'FAILED').length;
      if (failed > 0) map.set(t.id, failed);
    }
    return map;
  }, [termTabs, transcriptByCode]);
  const totalCredits = useMemo(() => allCourses.reduce((s, c) => s + c.credits, 0), [allCourses]);
  const passedCredits = useMemo(
    () => allCourses.reduce((s, c) => (classifyStatus(transcriptByCode.get(c.code.trim().toUpperCase())) === 'PASSED' ? s + c.credits : s), 0),
    [allCourses, transcriptByCode],
  );
  const progressSemesters = useMemo(() => progress.data?.semesters ?? [], [progress.data?.semesters]);
  const currentGpa = progress.data?.currentGpa ?? profile.data?.currentGpa ?? null;
  const isSearching = search.trim().length > 0;
  const visibleCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return isAllTerms ? termTabs.flatMap((t) => t.courses) : currentTab?.courses ?? [];
    return allCourses.filter((c) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || (c.groupName ?? '').toLowerCase().includes(q));
  }, [allCourses, currentTab, search, isAllTerms, termTabs]);

  // No automatic pick: until the student chooses a course, the side panel summarises the term instead.
  const selectedCourse = useMemo(
    () => (selectedCode ? visibleCourses.find((c) => c.code === selectedCode) ?? allCourses.find((c) => c.code === selectedCode) ?? null : null),
    [allCourses, selectedCode, visibleCourses],
  );
  const selectedTermLabel = useMemo(
    () => (selectedCourse ? termTabs.find((t) => t.courses.some((c) => c.code === selectedCourse.code))?.label : undefined),
    [selectedCourse, termTabs],
  );
  const detailQuery = useQuery({
    queryKey: ['student', 'curriculum-course-detail', selectedCourse?.courseId],
    queryFn: () => studentAcademicService.course(selectedCourse!.courseId),
    enabled: !!selectedCourse?.courseId,
    retry: false,
  });
  const blockSections = useMemo(
    () => (currentTab && !isSearching ? planSemesterBlocks(visibleCourses, currentTab.sem, profile.data?.cohort, blockConfigQuery.data, currentTab.prepIndex) : undefined),
    [currentTab, isSearching, visibleCourses, profile.data?.cohort, blockConfigQuery.data],
  );
  const allTermSections = useMemo(
    () =>
      isAllTerms && !isSearching
        ? termTabs.map((t) => ({ tab: t, sections: planSemesterBlocks(t.courses, t.sem, profile.data?.cohort, blockConfigQuery.data, t.prepIndex) }))
        : [],
    [isAllTerms, isSearching, termTabs, profile.data?.cohort, blockConfigQuery.data],
  );
  const maxCoursesLimit = blockConfigQuery.data?.limits.maxCoursesPerSemester ?? 7;
  const maxCreditsLimit = blockConfigQuery.data?.limits.maxCreditsPerSemester ?? 21;
  const overLimit = !!currentTab && currentTab.sem > 0 && (currentTab.courses.length > maxCoursesLimit || currentTab.credits > maxCreditsLimit);
  const adaptedDetail = useMemo(() => buildCurriculumCourseDetail(detailQuery.data, detailQuery.isError, selectedCourse), [detailQuery.data, detailQuery.isError, selectedCourse]);

  return {
    curriculum, coursesQuery, schedule, viewMode, setViewMode, activeTabId, setActiveTabId,
    search, setSearch, selectedCode, setSelectedCode, transcriptByCode, attemptHistoryByCode,
    transcriptRows: transcriptQuery.data ?? [],
    effectiveCurrentSem, allCourses, curriculumCodes, poolCourseCodes, termTabs, currentTab,
    totalCredits, passedCredits, currentGpa, progressSemesters, isSearching, visibleCourses, selectedCourse,
    selectedTermLabel, detailQuery, blockSections, maxCoursesLimit, maxCreditsLimit, overLimit, adaptedDetail,
    isAllTerms, failedByTabId, allTermSections, termGroups, nowTabId, termTimeLabels,
  };
}
