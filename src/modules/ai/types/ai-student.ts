// src/types/ai-student.ts
// Types cho Sprint 3: Chat AI + Lộ trình học (Roadmap) phía sinh viên.
// Mỗi field ánh xạ với schema MySQL (xem .md):
//   ai_conversations, ai_messages, ai_message_sources, course_recommendations,
//   study_plans + study_plan_courses (nguồn dữ liệu sinh roadmap).

/** ai_messages.sender */
export type AiChatSender = 'USER' | 'ASSISTANT';

/** ai_messages.question_category */
export type AiQuestionCategory =
  | 'POLICY'
  | 'COURSE_INFO'
  | 'STUDY_PLAN'
  | 'GRADUATION'
  | 'UNSUPPORTED'
  | 'OTHER';

/** ai_conversations.status */
export type AiConversationStatus = 'ACTIVE' | 'CLOSED';

/** course_recommendations.priority */
export type RoadmapPriority = 'HIGH' | 'MEDIUM' | 'LOW';

/** Trạng thái hiển thị của một học kỳ trong roadmap. */
export type RoadmapSemesterStatus = 'COMPLETED' | 'IN_PROGRESS' | 'PLANNED' | 'SUGGESTED';

/** Trạng thái hiển thị của một môn trong roadmap. */
export type RoadmapCourseStatus = 'PASSED' | 'IN_PROGRESS' | 'PLANNED' | 'SUGGESTED' | 'FAILED';

/** Một hội thoại chat AI (ai_conversations). */
export interface AiConversation {
  id: string;
  /** ai_conversations.user_id */
  userId: string;
  title: string | null;
  status: AiConversationStatus;
  /** Số tin nhắn trong hội thoại — tiện hiển thị, không có trong DB. */
  messageCount: number;
  lastMessageAt: string | null;
  /** ISO-8601 */
  createdAt: string;
}

/** Nguồn trích dẫn của một câu trả lời (ai_message_sources + document_chunks + knowledge_documents). */
export interface AiChatSource {
  /** ai_message_sources.chunk_id */
  chunkId: string;
  documentTitle: string;
  sectionTitle: string | null;
  quotedText: string | null;
  relevanceScore: number | null;
  rankPosition: number | null;
}

/** What an AI proposal changes: the roadmap, the Draft term, the student's marks, or a course's learning tasks. */
export type AiProposalKind = 'ROADMAP' | 'DRAFT' | 'GRADES' | 'TASKS';

/** A change proposed by the AI advisor (ai_plan_proposals), applied only when the student confirms. */
export interface AiPlanProposal {
  id: string;
  /** Missing on older proposals, which are roadmap changes. */
  kind?: AiProposalKind | null;
  status: 'PENDING' | 'APPLIED' | 'DISMISSED';
  summary: string;
  /** e.g. "PRO192 Object-Oriented Programming: SP2027 -> SU2027" */
  changes: string[];
  warnings: string[];
  terms: { semesterCode: string; totalCredits: number; courses: string[] }[];
  projectedGraduationTerm: string | null;
}

/** A link attached to an advisor answer (ai_message_attachments). */
export interface AiChatAttachment {
  kind: 'SYLLABUS' | 'LEARNING_PLAN' | 'DOCUMENT' | 'PAGE' | 'WEB' | 'SEARCH' | string;
  title: string;
  /** http(s) URL, or an in-app path starting with "/". */
  url: string;
  description: string | null;
  courseCode: string | null;
}

/** Một tin nhắn chat (ai_messages + sources). */
export interface AiChatMessage {
  id: string;
  conversationId: string;
  sender: AiChatSender;
  content: string;
  questionCategory: AiQuestionCategory | null;
  /** ai_messages.is_unsupported — câu hỏi ngoài phạm vi hỗ trợ. */
  isUnsupported: boolean;
  /** ai_messages.is_fallback — tin nhắn dự phòng khi gọi AI thất bại. */
  isFallback: boolean;
  /** ai_messages.confidence_score — chỉ có ở tin ASSISTANT. */
  confidenceScore: number | null;
  aiConfigurationId: string | null;
  sources: AiChatSource[];
  /** Links the advisor attached: syllabus, learning-plan resources, documents, FAAPS pages, web results. */
  attachments?: AiChatAttachment[];
  /** A roadmap change the advisor prepared in this answer; applied only when the student confirms. */
  proposal?: AiPlanProposal | null;
  wasHelpful: boolean | null;
  feedback: string | null;
  /** ISO-8601 */
  createdAt: string;
}

/** Body của POST /student/ai/conversations */
export interface CreateAiConversationDto {
  title?: string;
}

/** Body của POST /student/ai/conversations/{id}/messages */
export interface SendAiMessageDto {
  /** ai_messages.content — text, not null */
  content: string;
  /** The FAAPS page the student is chatting from, so the advisor knows what they are looking at. */
  currentPage?: string;
}

/** Kết quả gửi tin nhắn: cả tin USER vừa lưu và tin ASSISTANT vừa sinh. */
export interface SendAiMessageResult {
  userMessage: AiChatMessage;
  assistantMessage: AiChatMessage;
}

/** Body của PATCH /student/ai/messages/{id}/feedback */
export interface AiMessageFeedbackDto {
  /** ai_messages.was_helpful */
  wasHelpful: boolean;
  /** ai_messages.feedback — text, nullable */
  feedback?: string;
}

/** Một môn học trong lộ trình (course_recommendations + courses + study_plan_courses). */
/** How to study one course, written by the AI planner for this student. */
export interface StudyGuide {
  /** How to study it week by week. */
  approach: string;
  /** Topics or skills that carry most of the grade or matter for the target role. */
  focus: string[];
  /** How to reach the target score across the course's graded parts. */
  scorePlan: string | null;
  weeklyHours: number | null;
  resources: { title: string; kind: string | null; note: string | null }[];
}

export interface RoadmapCourse {
  /** courses.id */
  courseId: string;
  /** courses.code */
  courseCode: string;
  /** courses.name */
  courseName: string;
  /** courses.credits */
  credits: number;
  categoryName: string | null;
  /** curriculum_courses.is_mandatory */
  isMandatory: boolean;
  /** course_recommendations.priority */
  priority: RoadmapPriority;
  status: RoadmapCourseStatus;
  /** course_recommendations.reasoning — vì sao AI gợi ý môn này. */
  reason: string | null;
  /** Mã các môn tiên quyết (course_prerequisites). */
  prerequisites: string[];
  /** True when the student failed this course before and has to retake it. */
  retake?: boolean;
  /** How to study this course (coding, maths, language, OJT, capstone...). */
  studyTip?: string | null;
  /** Detailed study guide written by the AI planner (AI version, and custom versions edited from it). */
  guide?: StudyGuide | null;
  /** Score to aim for so the target GPA is reached (10-point scale). */
  targetScore?: number | null;
  /** The student's usual score in courses of this kind, from the transcript. */
  expectedScore?: number | null;
}

/** Một học kỳ trong lộ trình. */
export interface RoadmapSemester {
  /** curriculum_courses.semester_number */
  semesterNumber: number;
  /** semesters.code — vd "FA2026", null nếu là kỳ dự kiến chưa có mã. */
  semesterCode: string | null;
  title: string;
  totalCredits: number;
  status: RoadmapSemesterStatus;
  courses: RoadmapCourse[];
  note: string | null;
  /** Study method suggested for the term as a whole. */
  studyMethod?: string | null;
  /** Credit-weighted average of the course targets of this term. */
  targetGpa?: number | null;
  /** Cumulative GPA after this term if every target is met. */
  projectedCumulativeGpa?: number | null;
  /** Curriculum semester(s) of the term's courses: "Sem 7", "Sem 7–8", "Prep". */
  semesterLabel?: string | null;
}

/** A course already in the transcript. */
export interface JourneyCourse {
  courseCode: string;
  courseName: string;
  credits: number;
  score: number | null;
  status: 'PASSED' | 'FAILED' | 'EXEMPTED' | 'IN_PROGRESS' | string;
  /** For a course in progress: the score to aim for. */
  targetScore: number | null;
  /** For a course in progress: the usual score in this kind of course. */
  expectedScore?: number | null;
  studyTip: string | null;
  /** For a finished course: how it went and what to do about it. */
  review?: string | null;
  reviewTone?: 'STRONG' | 'GOOD' | 'OK' | 'IMPROVE' | 'RETAKE' | 'EXEMPT' | null;
}

/** A term from the transcript: completed, or the one in progress now. */
export interface JourneyTerm {
  semesterCode: string;
  title: string;
  status: 'COMPLETED' | 'IN_PROGRESS';
  credits: number;
  termGpa: number | null;
  cumulativeGpa: number | null;
  courses: JourneyCourse[];
  /** Curriculum semester(s) of the term's courses: "Sem 5", "Prep". */
  semesterLabel?: string | null;
}

/** How the plan compares with the Study Journey goals. */
export interface RoadmapGoalCheck {
  startTerm: string | null;
  targetGraduationTerm: string | null;
  projectedGraduationTerm: string | null;
  /** null when no target term was set. */
  onTrack: boolean | null;
  remainingCredits: number;
  recommendedCreditsPerTerm: number;
  currentGpa: number | null;
  targetGpa: number | null;
  /** Average score needed on the remaining credits to reach the target GPA. */
  requiredAverageScore: number | null;
  retakeCount: number;
}

/**
 * Lộ trình học do AI sinh — JSON cấu trúc backend trả về.
 * Ghép từ study_plans (title/summary) + course_recommendations (courses/reasoning).
 */
export interface StudyRoadmap {
  id: string;
  studentId: string;
  title: string;
  summary: string;
  /** ISO-8601 thời điểm AI sinh. */
  generatedAt: string;
  modelName: string | null;
  /** 0 - 1, null khi không có. */
  confidenceScore: number | null;
  totalSemesters: number;
  totalCredits: number;
  semesters: RoadmapSemester[];
  goalCheck?: RoadmapGoalCheck | null;
  /** Deadline risk, unreachable GPA, courses still in progress... */
  warnings?: string[];
  /** General study methods for this student. */
  studyMethods?: string[];
  /** Terms already in the transcript, oldest first. */
  completedTerms?: JourneyTerm[];
  /** The term in progress now, with targets for its courses. */
  currentTerm?: JourneyTerm | null;
}

/** Định hướng nghề nghiệp mà sinh viên chọn — quyết định trọng tâm của lộ trình. */
export type RoadmapOrientation = 'ACADEMIC' | 'JOB' | 'RESEARCH' | 'ENTREPRENEURIAL';

/** Body của POST /student/ai/roadmap */
export interface GenerateRoadmapDto {
  /** Mục tiêu tự do của sinh viên, vd "Ra trường đúng hạn, GPA >= 8.0". */
  goal?: string;
  /** Giới hạn tín chỉ mỗi kỳ mà sinh viên muốn. */
  maxCreditsPerSemester?: number;
  /**
   * Kỳ học dự kiến tốt nghiệp (semesters.id). Lấy từ `GET /student/semesters`.
   * Hiện BE chưa dùng field này — vẫn gửi lên để payload đúng thiết kế đã duyệt.
   */
  expectedGraduationSemesterId?: string;
  /** Định hướng nghề nghiệp. Hiện BE chưa dùng field này — vẫn gửi lên. */
  orientation?: RoadmapOrientation;
  /** GPA mục tiêu (0.00 - 10.00). Hiện BE chưa dùng field này — vẫn gửi lên. */
  targetGpa?: number;
}

/** The three roadmap versions: the rule-based plan, its AI refinement and the student's own edit. */
export type RoadmapVersionKind = 'SYSTEM' | 'AI' | 'CUSTOM';

/** GET /student/ai/roadmap/versions */
export interface RoadmapVersions {
  /** The version the student follows; null before any roadmap exists. */
  activeKind: RoadmapVersionKind | null;
  system: StudyRoadmap | null;
  ai: StudyRoadmap | null;
  custom: StudyRoadmap | null;
  /** The version the custom plan was edited from. */
  customBasedOn: 'SYSTEM' | 'AI' | null;
}

/** PUT /student/ai/roadmap/custom: which courses the student puts in each term and optional custom GPA targets. */
export interface SaveCustomRoadmapDto {
  basedOn: RoadmapVersionKind;
  terms: { semesterCode: string; courseIds: string[] }[];
  targetGpa?: number | null;
  courseTargetScores?: Record<string, number> | null;
}
