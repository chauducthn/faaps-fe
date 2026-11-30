import type { CurriculumCourseItem } from '../../../academic/types/curriculum';
import type { CourseSummary } from '../../../academic/types/course';

export interface CurriculumMoveChange {
  courseId: string;
  fromSemester: number;
  toSemester: number;
  isMandatory: boolean;
  groupName: string | null;
}

export interface CurriculumDraftDiff {
  added: CurriculumCourseItem[];
  moved: CurriculumMoveChange[];
  removed: CurriculumCourseItem[];
  totalChanges: number;
  hasChanges: boolean;
}

const EXCLUDED_CREDIT_PREFIX = /^(PHE|VOV|GDQP|OTP|TMI|TPI|PEN|TRS|LUK)/i;

export function calculateCountedCredits(courses: CurriculumCourseItem[]): number {
  return courses
    .filter((c) => c.semesterNumber > 0 && !EXCLUDED_CREDIT_PREFIX.test(c.courseCode))
    .reduce((sum, c) => sum + c.credits, 0);
}

export function buildDraftCourseItem(
  cohortId: string,
  course: Pick<CourseSummary, 'id' | 'code' | 'name' | 'credits' | 'status'>,
  semesterNumber: number,
  original?: CurriculumCourseItem,
): CurriculumCourseItem {
  if (original) {
    return {
      ...original,
      semesterNumber,
    };
  }
  return {
    id: `draft-${course.id}`,
    curriculumId: cohortId,
    courseId: course.id,
    courseCode: course.code,
    courseName: course.name,
    credits: course.credits,
    courseStatus: course.status,
    semesterNumber,
    isMandatory: true,
    groupName: null,
    createdAt: '',
    updatedAt: '',
  };
}

export function computeCurriculumDiff(
  serverCourses: CurriculumCourseItem[],
  draftCourses: CurriculumCourseItem[],
): CurriculumDraftDiff {
  const serverByCourseId = new Map(serverCourses.map((c) => [c.courseId, c]));
  const draftByCourseId = new Map(draftCourses.map((c) => [c.courseId, c]));

  const removed: CurriculumCourseItem[] = [];
  const moved: CurriculumMoveChange[] = [];
  const added: CurriculumCourseItem[] = [];

  for (const serverItem of serverCourses) {
    const draftItem = draftByCourseId.get(serverItem.courseId);
    if (!draftItem) {
      removed.push(serverItem);
    } else if (draftItem.semesterNumber !== serverItem.semesterNumber) {
      moved.push({
        courseId: serverItem.courseId,
        fromSemester: serverItem.semesterNumber,
        toSemester: draftItem.semesterNumber,
        isMandatory: serverItem.isMandatory,
        groupName: serverItem.groupName,
      });
    }
  }

  for (const draftItem of draftCourses) {
    if (!serverByCourseId.has(draftItem.courseId)) {
      added.push(draftItem);
    }
  }

  const totalChanges = added.length + moved.length + removed.length;
  return {
    added,
    moved,
    removed,
    totalChanges,
    hasChanges: totalChanges > 0,
  };
}

export function formatDiffSummary(diff: CurriculumDraftDiff): string {
  const parts: string[] = [];
  if (diff.added.length > 0) parts.push(`${diff.added.length} added`);
  if (diff.moved.length > 0) parts.push(`${diff.moved.length} moved`);
  if (diff.removed.length > 0) parts.push(`${diff.removed.length} removed`);
  return parts.join(', ');
}
