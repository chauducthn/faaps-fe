import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { attendanceService } from '../../services/attendance.service';
import type {
  AttendanceImportFilter,
  AttendanceImportPreview,
  AttendanceImportRowPage,
  AttendanceRecordQueryParams,
  AttendanceRule,
} from '../../types/attendance';

const KEY = ['admin', 'attendance'] as const;

export const useAttendanceDefaultRule = () =>
  useQuery({ queryKey: [...KEY, 'default'], queryFn: attendanceService.getDefaultRule });

export const useAttendanceOverrides = () =>
  useQuery({ queryKey: [...KEY, 'overrides'], queryFn: attendanceService.listOverrides });

export const useAttendanceImports = () =>
  useQuery({ queryKey: [...KEY, 'imports'], queryFn: attendanceService.listImports });

export const useAttendanceRecords = (params: AttendanceRecordQueryParams) =>
  useQuery({
    queryKey: [...KEY, 'records', params],
    queryFn: () => attendanceService.listRecords(params),
    placeholderData: keepPreviousData,
  });

export const IMPORT_PAGE_SIZE = 50;

/**
 * One page of a preview's rows. The preview response already holds the first page of its default filter, so that
 * page is shown without another request.
 */
export const useAttendanceImportRows = (preview: AttendanceImportPreview, filter: AttendanceImportFilter, page: number) => {
  const isFirstPage = filter === preview.rowsFilter && page === 0;
  const total = { ALL: preview.totalRows, ERROR: preview.errorRows, OK: preview.okRows, WARNING: preview.warningRows, FAIL: preview.failRows }[filter];
  return useQuery<AttendanceImportRowPage>({
    queryKey: [...KEY, 'import-rows', preview.importId, filter, page],
    queryFn: () => attendanceService.listImportRows(preview.importId, { filter, page, size: IMPORT_PAGE_SIZE }),
    initialData: isFirstPage
      ? { items: preview.rows, page: 0, pageSize: IMPORT_PAGE_SIZE, totalItems: total, totalPages: Math.max(1, Math.ceil(total / IMPORT_PAGE_SIZE)) }
      : undefined,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });
};

export const useStudentAttendanceRecords = (studentId: string | null) =>
  useQuery({
    queryKey: [...KEY, 'records', 'student', studentId],
    queryFn: () => attendanceService.listStudentRecords(studentId as string),
    enabled: !!studentId,
  });

export function useAttendanceConfigMutations() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    saveDefault: useMutation({ mutationFn: attendanceService.saveDefaultRule, onSuccess: refresh }),
    saveOverride: useMutation({
      mutationFn: (v: { courseId: string; rule: AttendanceRule }) =>
        attendanceService.saveOverride(v.courseId, v.rule),
      onSuccess: refresh,
    }),
    removeOverride: useMutation({ mutationFn: attendanceService.removeOverride, onSuccess: refresh }),
    // No batch endpoint: run the single-course calls together and refresh once.
    bulkSave: useMutation({
      mutationFn: async (v: { courseIds: string[]; rule: AttendanceRule }) => {
        const results = await Promise.allSettled(v.courseIds.map((id) => attendanceService.saveOverride(id, v.rule)));
        return { ok: results.filter((r) => r.status === 'fulfilled').length, failed: results.filter((r) => r.status === 'rejected').length };
      },
      onSuccess: refresh,
    }),
    bulkRemove: useMutation({
      mutationFn: async (courseIds: string[]) => {
        const results = await Promise.allSettled(courseIds.map((id) => attendanceService.removeOverride(id)));
        return { ok: results.filter((r) => r.status === 'fulfilled').length, failed: results.filter((r) => r.status === 'rejected').length };
      },
      onSuccess: refresh,
    }),
  };
}

export function useAttendanceImportMutations() {
  const qc = useQueryClient();
  return {
    preview: useMutation({ mutationFn: attendanceService.previewImport }),
    bulkDelete: useMutation({
      mutationFn: attendanceService.bulkDeleteImports,
      onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'imports'] }),
    }),
    confirm: useMutation({
      mutationFn: attendanceService.confirmImport,
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: [...KEY, 'imports'] });
        qc.invalidateQueries({ queryKey: [...KEY, 'records'] });
      },
    }),
  };
}

export function useAttendanceRecordMutations() {
  const qc = useQueryClient();
  return {
    bulkDelete: useMutation({
      mutationFn: attendanceService.bulkDeleteRecords,
      onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'records'] }),
    }),
  };
}
