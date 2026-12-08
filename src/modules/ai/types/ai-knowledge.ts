// Official facts the AI advisor may quote, and what students shared that waits for staff review.

export type AiFactCategory = 'TUITION' | 'DEADLINE' | 'REGULATION' | 'SCHEDULE' | 'COURSE_TIP' | 'OTHER';

export const AI_FACT_CATEGORIES: { value: AiFactCategory; label: string }[] = [
  { value: 'TUITION', label: 'Tuition & fees' },
  { value: 'DEADLINE', label: 'Deadline' },
  { value: 'REGULATION', label: 'Regulation' },
  { value: 'SCHEDULE', label: 'Schedule' },
  { value: 'COURSE_TIP', label: 'Course tip' },
  { value: 'OTHER', label: 'Other' },
];

export interface AiOfficialFact {
  id: string;
  category: AiFactCategory;
  title: string;
  content: string;
  courseCode: string | null;
  sourceUrl: string | null;
  effectiveFrom: string | null;
  validUntil: string | null;
  isActive: boolean;
  expired: boolean;
  updatedAt: string;
}

export interface SaveAiOfficialFact {
  category: AiFactCategory;
  title: string;
  content: string;
  courseCode?: string | null;
  sourceUrl?: string | null;
  effectiveFrom?: string | null;
  validUntil?: string | null;
  isActive?: boolean;
}

export interface AiKnowledgeCandidate {
  id: string;
  kind: 'COURSE_TIP' | 'FACT_CLAIM';
  courseCode: string | null;
  claim: string;
  /** Distinct students who shared something on the same topic. */
  studentCount: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export interface ReviewAiKnowledgeCandidate {
  action: 'APPROVE' | 'REJECT';
  category?: AiFactCategory;
  title?: string;
  content?: string;
  sourceUrl?: string | null;
  validUntil?: string | null;
}

export interface ExtractFactsOptions {
  sourceUrl?: string;
  effectiveFrom?: string;
  validUntil?: string;
  defaultCategory?: AiFactCategory;
}

export interface ExtractedFactsPreview {
  fileName: string;
  facts: SaveAiOfficialFact[];
  warnings: string[];
}
