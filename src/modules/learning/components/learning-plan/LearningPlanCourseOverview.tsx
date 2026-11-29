// Course Learning Plan / the course itself, above the goals and tasks: what the roadmap the student follows says
// about it (How it went / How to study it, from the System, AI or custom version), materials and references,
// then the course details (workload & difficulty, relations, description, learning outcomes).

import { useEffect, useMemo } from 'react';
import { useRoadmapVersions } from '../../../ai/hooks/queries/useAiStudentQueries';
import type { RoadmapVersions } from '../../../ai/types/ai-student';
import {
  buildGuides,
  CourseGuideSection,
  CourseMaterialsSection,
  guideFor,
  up,
} from '../../../ai/components/courseGuide';
import { CurriculumCourseDetailPanel } from '../curriculum/CurriculumCourseDetailPanel';
import { classifyStatus } from '../curriculum/curriculumCourseHelpers';
import { useCurriculumWorkspaceData } from '../curriculum/useCurriculumWorkspaceData';

/** The roadmap the student follows; the system one until they pick another. */
function followedRoadmap(versions: RoadmapVersions | undefined) {
  if (!versions) return null;
  const kind = versions.activeKind ?? 'SYSTEM';
  return (kind === 'AI' ? versions.ai : kind === 'CUSTOM' ? versions.custom : versions.system) ?? versions.system;
}

const ROADMAP_LABEL = { SYSTEM: 'system roadmap', AI: 'AI roadmap', CUSTOM: 'custom roadmap' } as const;

export function LearningPlanCourseOverview({ code, onOpenCourse }: { code: string; onOpenCourse: (code: string) => void }) {
  const d = useCurriculumWorkspaceData('info');
  const versionsQuery = useRoadmapVersions();
  const { setSelectedCode } = d;

  useEffect(() => {
    setSelectedCode(code);
  }, [code, setSelectedCode]);

  const roadmap = followedRoadmap(versionsQuery.data);
  const guides = useMemo(() => (roadmap ? buildGuides(roadmap) : null), [roadmap]);
  const course = d.allCourses.find((c) => up(c.code) === up(code)) ?? null;
  const row = d.transcriptByCode.get(up(code));
  const guide = course && guides ? guideFor(course, row?.courseCode, classifyStatus(row), guides) : null;
  const kind = versionsQuery.data?.activeKind ?? 'SYSTEM';

  if (!course) {
    return d.coursesQuery.isLoading ? <div className="h-24 animate-pulse rounded-lg bg-line-soft" /> : null;
  }

  return (
    <div className="space-y-2">
      <CourseGuideSection guide={guide} source={`From your ${ROADMAP_LABEL[kind]}`} />
      <CourseMaterialsSection code={course.code} name={course.name} materialLink={d.adaptedDetail?.materialLink} />
      <CurriculumCourseDetailPanel
        embedded
        selected={course}
        termLabel={d.selectedTermLabel}
        detail={d.adaptedDetail}
        curriculumCodes={d.curriculumCodes}
        transcriptRow={row}
        attemptHistory={d.attemptHistoryByCode.get(up(code))}
        isLoading={d.detailQuery.isLoading || d.detailQuery.isFetching}
        onNavigate={onOpenCourse}
      />
    </div>
  );
}
