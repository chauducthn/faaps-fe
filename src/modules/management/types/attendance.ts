/** The attendance condition of a course: how many sessions it has and how many a student may miss. */
export interface AttendanceRule {
  totalSessions: number;
  /** A student must attend at least this share of the sessions, e.g. 80. */
  minAttendancePercent: number;
  /** Warn the student once they have missed this many sessions. */
  warnAbsentSessions: number;
}

/** A course whose condition differs from the default. */
export interface CourseAttendanceOverride extends AttendanceRule {
  courseId: string;
  courseCode: string;
  courseName: string;
  updatedAt: string;
}

/** OK, WARNING (reached the warning point) or FAIL (missed more sessions than allowed). */
export type AttendanceResult = 'OK' | 'WARNING' | 'FAIL';

export interface AttendanceImportRow {
  lineNumber: number;
  studentCode: string;
  semesterCode: string;
  courseCode: string;
  totalSessions: number | null;
  absentSessions: number | null;
  /** Why the row cannot be imported. Null when the row is valid. */
  error: string | null;
  /** Result against the course condition. Null for invalid rows. */
  result: AttendanceResult | null;
}

/** Which preview rows to list: all of them, the invalid ones, or the valid ones with one result. */
export type AttendanceImportFilter = 'ALL' | 'ERROR' | AttendanceResult;

/**
 * An uploaded file checked by the server, before it is imported. It carries the counts and only the first page of
 * rows (a file can hold tens of thousands); further pages come from the rows endpoint.
 */
export interface AttendanceImportPreview {
  importId: string;
  fileName: string;
  totalRows: number;
  validRows: number;
  errorRows: number;
  okRows: number;
  warningRows: number;
  failRows: number;
  /** The filter `rows` is the first page of: ERROR when the file has invalid rows, otherwise ALL. */
  rowsFilter: AttendanceImportFilter;
  rows: AttendanceImportRow[];
}

export interface AttendanceImportRowPage {
  items: AttendanceImportRow[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface AttendanceImportHistoryItem {
  id: string;
  fileName: string;
  rowCount: number;
  warningCount: number;
  failCount: number;
  confirmedAt: string;
}

export interface AttendanceRecordItem {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  majorCode: string | null;
  cohortVersion: string | null;
  semesterCode: string;
  courseCode: string;
  courseName: string;
  totalSessions: number;
  absentSessions: number;
  absentRate: number;
  result: AttendanceResult;
  updatedAt: string;
}

export interface AttendanceRecordPage {
  items: AttendanceRecordItem[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  semesters: string[];
}

export interface AttendanceRecordQueryParams {
  search?: string;
  semester?: string;
  result?: 'ALL' | AttendanceResult;
  page?: number;
  size?: number;
}

/** Number of sessions a student may miss before failing the attendance condition. */
export function maxAbsentSessions(rule: AttendanceRule): number {
  return Math.floor((rule.totalSessions * (100 - rule.minAttendancePercent)) / 100);
}

export function attendanceResult(rule: AttendanceRule, absent: number): AttendanceResult {
  if (absent > maxAbsentSessions(rule)) return 'FAIL';
  if (absent >= rule.warnAbsentSessions) return 'WARNING';
  return 'OK';
}

/**
 * The warning point that goes with a rule: half of the absences it allows, rounded up, at least 1.
 * 20 sessions at 80% allow 4 absences so warning starts at 2; 10 sessions allow 2 so it starts at 1.
 */
export function defaultWarnAbsentSessions(totalSessions: number, minAttendancePercent: number): number {
  const max = maxAbsentSessions({ totalSessions, minAttendancePercent, warnAbsentSessions: 0 });
  return Math.max(1, Math.ceil(max / 2));
}
