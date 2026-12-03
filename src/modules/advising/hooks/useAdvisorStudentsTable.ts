// State, viewport row-fitting, filter options, and query hook for Advisor Student Management.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { useAdviseeStudents } from './queries/useAdvisorQueries';
import {
  deriveStudentFilterOptions,
  gpaBandBounds,
  type GpaBand,
} from '../components/students/AdvisorStudentFilterBar';
import type { AcademicStatus } from '../types/advising';

export type StudentStatusFilter = 'ALL' | AcademicStatus;

const DEFAULT_PAGE_SIZE = 7;
const THEAD_HEIGHT_PX = 40;
const ROW_HEIGHT_PX = 64;

export function useAdvisorStudentsTable() {
  const [status, setStatus] = useState<StudentStatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [major, setMajor] = useState('');
  const [cohort, setCohort] = useState('');
  const [semester, setSemester] = useState('');
  const [gpaBand, setGpaBand] = useState<GpaBand>('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const tableViewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = tableViewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const syncRows = () => {
      if (el.clientHeight <= THEAD_HEIGHT_PX) return;
      const fit = Math.max(4, Math.min(15, Math.floor((el.clientHeight - THEAD_HEIGHT_PX) / ROW_HEIGHT_PX)));
      setPageSize((prev) => (prev === fit ? prev : fit));
    };
    syncRows();
    const observer = new ResizeObserver(syncRows);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const debouncedSearch = useDebounce(search.trim(), 250);
  const gpaBounds = useMemo(() => gpaBandBounds(gpaBand), [gpaBand]);
  const allStatsQuery = useAdviseeStudents({ status: 'ALL', page: 0, size: 100 });
  const filterOptions = useMemo(
    () => deriveStudentFilterOptions(allStatsQuery.data?.items ?? [], major),
    [allStatsQuery.data?.items, major],
  );
  const activeCohort = cohort && filterOptions.cohorts.includes(cohort) ? cohort : '';

  const query = useAdviseeStudents({
    search: debouncedSearch || undefined,
    status,
    major: major || undefined,
    cohort: activeCohort || undefined,
    semester: semester ? Number(semester) : undefined,
    minGpa: gpaBounds.minGpa,
    maxGpa: gpaBounds.maxGpa,
    page,
    size: pageSize,
  });

  const students = useMemo(() => query.data?.items ?? [], [query.data?.items]);
  const totalRows = query.data?.totalElements ?? students.length;
  const totalPages = Math.max(1, query.data?.totalPages ?? Math.ceil(totalRows / pageSize));
  const firstRow = totalRows === 0 ? 0 : page * pageSize + 1;
  const lastRow = Math.min((page + 1) * pageSize, totalRows);

  useEffect(() => {
    if (page > 0 && page >= totalPages) setPage(totalPages - 1);
  }, [page, totalPages]);

  const counts = useMemo(() => {
    const all = allStatsQuery.data?.items ?? [];
    return {
      total: allStatsQuery.data?.totalElements ?? all.length,
      active: all.filter((s) => s.academicStatus === 'ACTIVE').length,
      probation: all.filter((s) => s.academicStatus === 'PROBATION').length,
      suspended: all.filter((s) => s.academicStatus === 'SUSPENDED').length,
    };
  }, [allStatsQuery.data]);

  const hasActiveFilters = Boolean(
    search.trim() || status !== 'ALL' || major || activeCohort || semester || gpaBand,
  );

  return {
    status,
    search,
    major,
    activeCohort,
    semester,
    gpaBand,
    page,
    pageSize,
    students,
    totalRows,
    totalPages,
    firstRow,
    lastRow,
    counts,
    filterOptions,
    hasActiveFilters,
    query,
    allStatsQuery,
    tableViewportRef,
    setPage,
    setPageSize,
    selectStatus: (next: StudentStatusFilter) => { setStatus(next); setPage(0); },
    onSearchChange: (next: string) => { setSearch(next); setPage(0); },
    onMajorChange: (next: string) => { setMajor(next); setPage(0); },
    onCohortChange: (next: string) => { setCohort(next); setPage(0); },
    onSemesterChange: (next: string) => { setSemester(next); setPage(0); },
    onGpaBandChange: (next: GpaBand) => { setGpaBand(next); setPage(0); },
    resetFilters: () => {
      setStatus('ALL');
      setSearch('');
      setMajor('');
      setCohort('');
      setSemester('');
      setGpaBand('');
      setPage(0);
    },
  };
}
