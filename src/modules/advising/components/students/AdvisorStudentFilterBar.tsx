// Filter toolbar and option derivation helpers for the Advisor Student Management table.

import { ArrowCounterClockwise as RotateCcw, CaretDown as ChevronDown } from '@phosphor-icons/react';
import type { AdviseeStudent } from '../../types/advising';
import { ADVISOR_SELECT_CLASS, AdvisorSearchField } from '../workspace/AdvisorFilters';

export type GpaBand = '' | 'AT_RISK' | 'AVERAGE' | 'GOOD' | 'EXCELLENT';

export const GPA_BAND_OPTIONS: { value: GpaBand; label: string }[] = [
  { value: 'AT_RISK', label: 'At risk (< 5.0)' },
  { value: 'AVERAGE', label: 'Pass (5.0 – 6.49)' },
  { value: 'GOOD', label: 'Good (6.5 – 7.99)' },
  { value: 'EXCELLENT', label: 'Excellent (>= 8.0)' },
];

export function gpaBandBounds(band: GpaBand): { minGpa?: number; maxGpa?: number } {
  switch (band) {
    case 'AT_RISK':
      return { maxGpa: 5 };
    case 'AVERAGE':
      return { minGpa: 5, maxGpa: 6.5 };
    case 'GOOD':
      return { minGpa: 6.5, maxGpa: 8 };
    case 'EXCELLENT':
      return { minGpa: 8 };
    default:
      return {};
  }
}

export interface StudentFilterOptions {
  majors: { code: string; name: string }[];
  cohorts: string[];
  semesters: number[];
}

export function deriveStudentFilterOptions(
  students: AdviseeStudent[],
  selectedMajor: string,
): StudentFilterOptions {
  const majorMap = new Map<string, string>();
  const cohortSet = new Set<string>();
  const semSet = new Set<number>();

  for (const s of students) {
    if (s.majorCode) {
      majorMap.set(s.majorCode, s.majorName || s.majorCode);
    }
    if (!selectedMajor || s.majorCode === selectedMajor) {
      const cohort = s.curriculumVersion?.trim();
      if (cohort) cohortSet.add(cohort);
    }
    if (typeof s.currentSemester === 'number' && s.currentSemester > 0) {
      semSet.add(s.currentSemester);
    }
  }

  return {
    majors: [...majorMap.entries()]
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.code.localeCompare(b.code)),
    cohorts: [...cohortSet].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    semesters: [...semSet].sort((a, b) => a - b),
  };
}

export interface AdvisorStudentFilterBarProps {
  search: string;
  major: string;
  cohort: string;
  semester: string;
  gpaBand: GpaBand;
  options: StudentFilterOptions;
  hasActiveFilters: boolean;
  onSearchChange: (value: string) => void;
  onMajorChange: (value: string) => void;
  onCohortChange: (value: string) => void;
  onSemesterChange: (value: string) => void;
  onGpaBandChange: (value: GpaBand) => void;
  onReset: () => void;
}

export function AdvisorStudentFilterBar({
  search,
  major,
  cohort,
  semester,
  gpaBand,
  options,
  hasActiveFilters,
  onSearchChange,
  onMajorChange,
  onCohortChange,
  onSemesterChange,
  onGpaBandChange,
  onReset,
}: AdvisorStudentFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line-soft bg-surface-page/50 px-3 py-2.5 lg:flex-nowrap">
      <AdvisorSearchField
        value={search}
        onChange={onSearchChange}
        placeholder="Name, email or student ID..."
        ariaLabel="Search assigned students"
        className="lg:min-w-[200px]"
      />

      <div className="relative w-[calc(50%-0.25rem)] shrink-0 sm:w-[156px]">
        <select
          value={major}
          onChange={(e) => onMajorChange(e.target.value)}
          aria-label="Filter by major"
          className={ADVISOR_SELECT_CLASS}
        >
          <option value="">All majors</option>
          {options.majors.map((m) => (
            <option key={m.code} value={m.code}>
              {m.code} — {m.name}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" />
      </div>

      <div className="relative w-[calc(50%-0.25rem)] shrink-0 sm:w-[130px]">
        <select
          value={cohort}
          onChange={(e) => onCohortChange(e.target.value)}
          aria-label="Filter by cohort"
          className={ADVISOR_SELECT_CLASS}
        >
          <option value="">All cohorts</option>
          {options.cohorts.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" />
      </div>

      <div className="relative w-[calc(50%-0.25rem)] shrink-0 sm:w-[136px]">
        <select
          value={semester}
          onChange={(e) => onSemesterChange(e.target.value)}
          aria-label="Filter by semester"
          className={ADVISOR_SELECT_CLASS}
        >
          <option value="">All semesters</option>
          {options.semesters.map((sem) => (
            <option key={sem} value={String(sem)}>
              Sem {sem}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" />
      </div>

      <div className="relative w-[calc(50%-0.25rem)] shrink-0 sm:w-[154px]">
        <select
          value={gpaBand}
          onChange={(e) => onGpaBandChange(e.target.value as GpaBand)}
          aria-label="Filter by GPA"
          className={ADVISOR_SELECT_CLASS}
        >
          <option value="">All GPAs</option>
          {GPA_BAND_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" />
      </div>

      <button
        type="button"
        onClick={onReset}
        disabled={!hasActiveFilters}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-[13px] font-medium text-ink-muted transition-colors hover:border-brand hover:text-brand-ink disabled:cursor-default disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink-muted"
      >
        <RotateCcw className="size-3.5" aria-hidden /> Reset
      </button>
    </div>
  );
}
