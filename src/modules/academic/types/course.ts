// src/types/course.ts
// DBML reference:
//   courses (id, code, name, credits, category_id, description, objectives,
//            learning_outcomes, status)
//   course_prerequisites (course_id, prerequisite_course_id, group_no, type, minimum_score)
//   course_categories (id, code, name)

export type CourseStatus = 'ACTIVE' | 'INACTIVE';
export type PrerequisiteType = 'PREREQUISITE' | 'REPLACEMENT';
export type RelationKind = PrerequisiteType;
export type WorkloadLevel = 'LIGHT' | 'MEDIUM' | 'HEAVY';
export type WorkloadSource = 'MANUAL' | 'DATA_ADJUSTED' | 'RULE_BASED';

export interface CourseWorkloadStats {
  sampleSize: number;
  failRate: number | null;
  avgScore: number | null;
  sufficientSample: boolean;
  dataAdjustment: number;
}

export interface CourseWorkload {
  level: WorkloadLevel;
  score: number;
  source: WorkloadSource;
  manualLevel: WorkloadLevel | null;
  ruleLevel: WorkloadLevel;
  ruleScore: number;
  ruleReasons: string[];
  stats: CourseWorkloadStats;
}

export interface CourseCategory {
  id: string;
  code: string;
  name: string;
}

export interface CourseSummary {
  id: string;
  code: string;
  name: string;
  credits: number;
  categoryId: string;
  categoryCode: string;
  categoryName: string;
  /** FPT narrow specialization (Chuyên ngành hẹp), e.g. "Node.js", ".NET", "Game Development". Null = foundation/common. */
  specialization?: string | null;
  status: CourseStatus;
  /** Link to the course materials. The backend does not store it yet (see BE_TODO_courses.md). */
  materialLink?: string | null;
  workload?: CourseWorkload | null;
  prerequisiteCount: number;
  usedInCurriculumCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CourseDetail extends CourseSummary {
  description: string | null;
  objectives: string | null;
  learningOutcomes: string | null;
  knowledgeBlock?: string | null;
  gradingStructure?: string | null;
  // Flat list of relations this course has to other courses
  relations: CourseRelation[];
  // Courses that list THIS course as a prerequisite
  referencedBy: { courseId: string; courseCode: string; courseName: string }[];
}

export interface CourseRelation {
  relationId: string;            // course_prerequisites.id
  kind: RelationKind;
  groupNo: number;               // rows with the same group_no are alternatives (OR)
  otherCourseId: string;
  otherCourseCode: string;
  otherCourseName: string;
  minimumScore: number | null;
  /** For a REPLACEMENT relation: the cohort the substitution starts at (null = all cohorts). */
  scopeCurriculumVersionId?: string | null;
  /** Human-readable label of the scope, e.g. "SE K18". */
  scopeCurriculumVersion?: string | null;
  /** Why the substitution was declared. */
  reason?: string | null;
}

export interface CourseFilterParams {
  search?: string;
  categoryId?: string;
  status?: CourseStatus | 'ALL';
  /** Filter the catalogue by number of credits (FE-03). */
  credits?: number;
  workloadLevel?: WorkloadLevel | 'ALL';
  /** FPT narrow specialization (Chuyên ngành hẹp), e.g. "Node.js". Mock-only filter for sem 7-9. */
  specialization?: string;
  page?: number;
  size?: number;
  sort?:
    | 'code,asc'
    | 'code,desc'
    | 'name,asc'
    | 'name,desc'
    | 'credits,asc'
    | 'credits,desc'
    | 'categoryCode,asc'
    | 'categoryCode,desc'
    | 'categoryName,asc'
    | 'categoryName,desc'
    | 'prerequisiteCount,asc'
    | 'prerequisiteCount,desc'
    | 'status,asc'
    | 'status,desc'
    | 'createdAt,desc'
    | 'createdAt,asc';
}

export interface CreateCourseDto {
  code: string;
  name: string;
  credits: number;
  categoryId: string;
  description?: string | null;
  objectives?: string | null;
  learningOutcomes?: string | null;
  status?: CourseStatus;
  materialLink?: string | null;
  workloadLevel?: WorkloadLevel | 'AUTO' | null;
  /** Saved with the course on create (POST /admin/courses `prerequisites`). */
  prerequisites?: { prerequisiteCourseId: string; groupNo: number; type: PrerequisiteType }[];
}

export type UpdateCourseDto = Partial<Omit<CreateCourseDto, 'prerequisites'>>;

export interface AddCourseRelationDto {
  kind: RelationKind;
  groupNo: number;
  otherCourseId: string;
  minimumScore?: number | null;
  /** For a REPLACEMENT relation: the cohort the substitution starts at (null = all cohorts). */
  scopeCurriculumVersionId?: string | null;
  /** Why the substitution was declared. */
  reason?: string | null;
}

export interface UpdateCourseRelationDto {
  groupNo?: number;
  minimumScore?: number | null;
}

export interface CourseImportRow {
  rowNumber: number; code: string; name: string; credits: number; categoryId: string;
  categoryName: string; description: string; prerequisites: string; objectives: string;
  learningOutcomes: string; courseStatus?: string; materialLink?: string | null;
  knowledgeBlock?: string | null; gradingStructure?: string | null; status: string; errors: string[];
  /** How the Prerequisites cell was read, e.g. "PRO192 or PRF192; MAE101". */
  prerequisitesParsed?: string | null;
  /** Problems that do not block the row, such as a prerequisite code that matches no course. */
  warnings?: string[];
}
export interface CourseImportPreview { totalRows: number; validRows: number; errorRows: number; items: CourseImportRow[] }
