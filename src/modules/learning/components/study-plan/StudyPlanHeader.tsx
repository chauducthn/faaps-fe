// src/modules/learning/components/study-plan/StudyPlanHeader.tsx
// Hero banner + toolbar of the student's study plan page.
// The hero shows the curriculum and the placement counters, the toolbar holds the
// search box and the Validate / Save / Export / Reset actions.

import {
  BookOpenText as BookOpenCheck,
  DownloadSimple as Download,
  GraduationCap,
  SpinnerGap as Loader2,
  PaperPlaneTilt,
  ArrowCounterClockwise as RotateCcw,
  FloppyDisk as Save,
  ShieldCheck,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import {
  studentPrimaryButtonClass,
  studentSecondaryButtonClass,
  studentTagClass,
} from '@/shared/components/learning/studentStyles';

interface HeroProps {
  majorCode: string;
  curriculumName: string;
  placedCount: number;
  totalCount: number;
  totalCredits: number;
  validated: boolean;
  issueCount: number;
}

export function StudyPlanHero({
  majorCode,
  curriculumName,
  placedCount,
  totalCount,
  totalCredits,
  validated,
  issueCount,
}: HeroProps) {
  return (
    <div className="rounded-lg bg-brand px-6 py-6 text-white">
      <h1 className="flex items-center gap-2.5 text-2xl font-semibold leading-tight tracking-tight">
        <GraduationCap className="size-7" aria-hidden />
        Study Plan
      </h1>
      <p className="mt-2 max-w-xl text-sm font-medium leading-relaxed text-white/90">
        Drag courses from the pool into semesters to plan your path through {majorCode} — {curriculumName}.
        Validate before saving: prerequisites must sit in an earlier semester.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className={cn(studentTagClass, 'bg-white/20 text-white ring-1 ring-inset ring-white/40')}>
          {placedCount}/{totalCount} placed
        </span>
        <span className={cn(studentTagClass, 'bg-white/20 tabular-nums text-white ring-1 ring-inset ring-white/40')}>
          {totalCredits} credits planned
        </span>
        {validated && issueCount === 0 && (
          <span className={cn(studentTagClass, 'bg-emerald-600 text-white')}>Valid plan</span>
        )}
        {issueCount > 0 && (
          <span className={cn(studentTagClass, 'bg-red-600 text-white')}>
            {issueCount} issue{issueCount === 1 ? '' : 's'}
          </span>
        )}
      </div>
    </div>
  );
}

interface ToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  onValidate: () => void;
  onSave: () => void;
  onSendToAdvisor?: () => void;
  onExport: () => void;
  onReset: () => void;
  saving: boolean;
  sending?: boolean;
  validated: boolean;
  issueCount: number;
}

export function StudyPlanToolbar({
  search,
  onSearchChange,
  onValidate,
  onSave,
  onSendToAdvisor,
  onExport,
  onReset,
  saving,
  sending = false,
  validated,
  issueCount,
}: ToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-4 py-3 shadow-2xs">
      <label className="flex h-9 min-w-52 flex-1 items-center gap-2 rounded-md border border-line bg-white px-3 transition-colors hover:border-ink-subtle/50 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15 sm:max-w-xs">
        <BookOpenCheck className="size-4 shrink-0 text-ink-subtle" aria-hidden />
        <input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search code or name..."
          aria-label="Search courses"
          className="flex-1 bg-transparent text-sm font-medium text-ink-primary outline-none placeholder:font-normal placeholder:text-ink-subtle"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onValidate}
          className={cn(studentSecondaryButtonClass, 'border-brand/30 text-brand-ink hover:bg-brand-soft')}
        >
          <ShieldCheck className="size-4" aria-hidden />
          Validate Plan
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saving || sending || (validated && issueCount > 0)}
          title={validated && issueCount > 0 ? 'Resolve prerequisite issues before saving' : 'Save each semester as a draft study plan'}
          className={studentSecondaryButtonClass}
        >
          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
          {saving ? 'Saving...' : 'Save Plan'}
        </button>
        {onSendToAdvisor && (
          <button
            type="button"
            onClick={onSendToAdvisor}
            disabled={saving || sending || (validated && issueCount > 0)}
            title="Save and send your planned semesters to your advisor for review"
            className={studentPrimaryButtonClass}
          >
            {sending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <PaperPlaneTilt className="size-4" aria-hidden />}
            {sending ? 'Sending...' : 'Send to advisor'}
          </button>
        )}
        <button type="button" onClick={onExport} className={studentSecondaryButtonClass}>
          <Download className="size-4" aria-hidden />
          Export XLSX
        </button>
        <button
          type="button"
          onClick={onReset}
          className={cn(studentSecondaryButtonClass, 'px-2.5')}
          title="Clear your drag & drop draft"
          aria-label="Clear your drag & drop draft"
        >
          <RotateCcw className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
