// Types for the Students to Advise page (Flow 3 — passive advising).
// Contract: GET /advisor/outreach/semesters, GET /advisor/outreach/students/{id}/signals,
//           POST /advisor/ai/students/{id}/outreach-draft.

export interface OutreachSemester {
  id: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  current: boolean;
  /** Imported attendance rows for this semester. */
  attendanceRows: number;
  /** Imported grade rows for this semester. */
  gradeRows: number;
}

export interface AttendanceSignal {
  courseCode: string;
  courseName: string;
  semesterCode: string | null;
  absentSessions: number;
  totalSessions: number;
  /** Percent, 0-100. */
  absentRate: number;
  /** PASS | WARNING | FAIL. */
  result: string;
}

export interface GradeSignal {
  courseCode: string;
  courseName: string;
  semesterCode: string | null;
  finalScore: number | null;
  status: string;
  attemptNumber: number;
}

export interface ContactSignal {
  id: string;
  sessionType: string;
  status: string;
  scheduledAt: string | null;
  agenda: string | null;
  summary: string | null;
  advisorName: string | null;
}

export interface SemesterGpa {
  semesterCode: string;
  semesterGpa: number | null;
  cumulativeGpa: number | null;
}

export interface StudentSignals {
  studentId: string;
  student: {
    fullName: string;
    email: string;
    studentCode: string;
    currentGpa: number | null;
    academicStatus: string | null;
  };
  attendance: AttendanceSignal[];
  lowGrades: GradeSignal[];
  gpaHistory: SemesterGpa[];
  contacts: ContactSignal[];
}

export interface OutreachDraft {
  subject: string;
  message: string;
  /** true when AI was unavailable and the template was used. */
  fallback: boolean;
}

export interface AtRiskFilters {
  semesterId?: string;
  riskLevel?: string;
  reason?: string;
}
