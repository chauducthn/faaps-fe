import type { ReactNode } from 'react';
import { Briefcase, CalendarBlank, Flask, GraduationCap, RocketLaunch, TrendUp } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { RoadmapOrientation } from '../../../ai/types/ai-student';
import { GPA_PRESETS, ORIENTATION_OPTIONS, type GraduationTermOption } from './studyJourneyHelpers';
import {
  studentChipActiveClass,
  studentChipClass,
  studentInputClass,
  studentLabelClass,
  studentPaneClass,
  studentPaneScrollClass,
  studentTagClass,
} from '@/shared/components/learning/studentStyles';

const ORIENTATION_ICONS: Record<RoadmapOrientation, typeof Briefcase> = {
  JOB: Briefcase,
  ACADEMIC: GraduationCap,
  RESEARCH: Flask,
  ENTREPRENEURIAL: RocketLaunch,
};

interface Props {
  termOptions: GraduationTermOption[];
  recommendedTerm: GraduationTermOption | null;
  activeTermCode: string;
  remainingCredits: number;
  orientation: RoadmapOrientation;
  targetJobRole: string;
  roleChips: string[];
  targetGpa: number;
  onSelectTerm: (code: string) => void;
  onSelectOrientation: (v: RoadmapOrientation) => void;
  onChangeRole: (v: string) => void;
  onChangeGpa: (v: number) => void;
  /** Sizing from the page; the three steps scroll inside one pane. */
  className?: string;
  /** Pinned under the scrolling steps (summary and actions). */
  footer?: ReactNode;
}

export function StudyJourneyGoalCards({
  termOptions, recommendedTerm, activeTermCode, remainingCredits,
  orientation, targetJobRole, roleChips, targetGpa,
  onSelectTerm, onSelectOrientation, onChangeRole, onChangeGpa, className, footer,
}: Props) {
  return (
    <div className={cn(studentPaneClass, className)}>
    <div className={cn(studentPaneScrollClass, 'divide-y divide-line-soft')}>
      <section className="p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
              <CalendarBlank className="size-[18px]" aria-hidden />
            </span>
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-ink-primary">1. Expected Graduation Semester</h2>
              <p className="text-xs text-ink-muted">Choose when you plan to complete your final capstone semester.</p>
            </div>
          </div>
          {recommendedTerm && (
            <span className={cn(studentTagClass, 'bg-brand-soft text-brand-ink ring-1 ring-inset ring-brand/20')}>
              On-track: {recommendedTerm.code}
            </span>
          )}
        </div>

        <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
          {termOptions.map((opt) => {
            const active = opt.code === activeTermCode;
            const avgCr = remainingCredits > 0 ? Math.ceil(remainingCredits / opt.termsFromNow) : 0;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => onSelectTerm(opt.code)}
                className={cn(
                  'relative rounded-lg border px-3 py-2.5 text-left transition-colors',
                  active
                    ? 'border-brand bg-brand-soft/60 ring-2 ring-brand/15'
                    : 'border-line bg-white hover:border-brand/40',
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={cn(
                      'font-mono text-sm font-semibold',
                      active ? 'text-brand-ink' : 'text-ink-primary',
                    )}
                  >
                    {opt.code}
                  </span>
                  {opt.recommended && (
                    <span
                      className={cn(
                        studentTagClass,
                        'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15',
                      )}
                    >
                      Best fit
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-ink-muted">{opt.label}</p>
                <p className="mt-1.5 font-mono text-[10px] font-semibold tabular-nums text-ink-subtle">
                  {opt.termsFromNow} {opt.termsFromNow === 1 ? 'term' : 'terms'} · ~{avgCr} cr/term
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="p-4">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
            <Briefcase className="size-[18px]" aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-ink-primary">2. Career &amp; Outcome Orientation</h2>
            <p className="text-xs text-ink-muted">Select your post-graduation direction and target job role.</p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {ORIENTATION_OPTIONS.map((opt) => {
            const Icon = ORIENTATION_ICONS[opt.value];
            const active = orientation === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSelectOrientation(opt.value)}
                className={cn(
                  'flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors',
                  active
                    ? 'border-brand bg-brand-soft/60 ring-2 ring-brand/15'
                    : 'border-line bg-white hover:border-brand/40',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md',
                    active ? 'bg-brand text-white' : 'bg-surface-page text-ink-muted ring-1 ring-inset ring-line',
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p
                    className={cn(
                      'text-xs font-semibold',
                      active ? 'text-brand-ink' : 'text-ink-primary',
                    )}
                  >
                    {opt.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">{opt.hint}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3">
          <label htmlFor="target-job-role" className={studentLabelClass}>
            Target Job Role / Specialization Focus
          </label>
          <input
            id="target-job-role"
            type="text"
            value={targetJobRole}
            onChange={(e) => onChangeRole(e.target.value)}
            placeholder="e.g. Backend Java Engineer, IC Design Engineer, AI/ML Engineer…"
            className={studentInputClass()}
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {roleChips.map((role) => {
              const selected = targetJobRole.trim().toLowerCase() === role.toLowerCase();
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => onChangeRole(role)}
                  className={selected ? studentChipActiveClass : studentChipClass}
                >
                  {role}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
              <TrendUp className="size-[18px]" aria-hidden />
            </span>
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-ink-primary">3. Desired GPA Target</h2>
              <p className="text-xs text-ink-muted">Set your cumulative graduation GPA goal on the 10-point scale.</p>
            </div>
          </div>
          <span className="rounded-md bg-brand-soft px-3 py-1 font-mono text-base font-semibold tabular-nums text-brand-ink ring-1 ring-inset ring-brand/20">
            {targetGpa.toFixed(1)}
          </span>
        </div>

        <div className="mt-3">
          <input
            type="range"
            min={5.0}
            max={9.5}
            step={0.1}
            value={targetGpa}
            onChange={(e) => onChangeGpa(Number(e.target.value))}
            aria-label="Target GPA"
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-line-soft accent-brand"
          />
          <div className="mt-1.5 flex justify-between font-mono text-[10px] tabular-nums text-ink-subtle">
            <span>5.0</span>
            <span>6.5</span>
            <span>7.0</span>
            <span>8.0</span>
            <span>9.0</span>
            <span>9.5</span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {GPA_PRESETS.map((p) => {
            const active = Math.abs(targetGpa - p.value) < 0.05;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => onChangeGpa(p.value)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors',
                  active
                    ? 'border-brand bg-brand-soft text-brand-ink'
                    : 'border-line bg-white text-ink-secondary hover:border-brand/40',
                )}
              >
                <span className="font-mono font-semibold">≥ {p.label}</span>
                <span className="text-[11px] opacity-75">{p.rank}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
    {footer}
    </div>
  );
}
