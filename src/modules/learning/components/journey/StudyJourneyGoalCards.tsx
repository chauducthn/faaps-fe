// Right column of Study Journey: where the student stands, then the three goals. Each goal keeps one short line
// on what it means for the plan; longer explanations live in tooltips so the column stays light.

import { useId, useMemo, useState, type ReactNode } from 'react';
import {
  Briefcase,
  CaretDown,
  CheckCircle,
  Flask,
  GraduationCap,
  RocketLaunch,
  WarningCircle,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { RoadmapOrientation } from '../../../ai/types/ai-student';
import {
  GPA_PRESETS,
  ORIENTATION_OPTIONS,
  type GpaFeasibility,
  type GraduationTermOption,
} from './studyJourneyHelpers';
import {
  studentEyebrowClass,
  studentInputClass,
  studentPaneClass,
  studentPaneScrollClass,
  studentProgressFillClass,
  studentProgressTrackClass,
  studentSelectClass,
  studentTagClass,
} from '@/shared/components/learning/studentStyles';

const ORIENTATION_ICONS: Record<RoadmapOrientation, typeof Briefcase> = {
  JOB: Briefcase,
  ACADEMIC: GraduationCap,
  RESEARCH: Flask,
  ENTREPRENEURIAL: RocketLaunch,
};

/** Credits per term above 18 get heavy; above 21 they break the usual registration limit. */
function paceOf(creditsPerTerm: number) {
  if (creditsPerTerm > 21) return { label: 'Overload', cls: 'bg-red-50 text-red-700 ring-red-600/15' };
  if (creditsPerTerm > 18) return { label: 'Heavy', cls: 'bg-amber-50 text-amber-700 ring-amber-600/15' };
  return { label: 'Comfortable', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15' };
}

const FEASIBILITY_TONE: Record<GpaFeasibility['status'], string> = {
  DONE: 'border-emerald-200 bg-emerald-50/70 text-emerald-800',
  ON_TRACK: 'border-emerald-200 bg-emerald-50/70 text-emerald-800',
  AMBITIOUS: 'border-amber-200 bg-amber-50/70 text-amber-900',
  UNREALISTIC: 'border-red-200 bg-red-50/70 text-red-800',
  NO_DATA: 'border-line bg-surface-page text-ink-muted',
};

interface Props {
  termOptions: GraduationTermOption[];
  recommendedTerm: GraduationTermOption | null;
  activeTermCode: string;
  remainingCredits: number;
  passedCredits: number;
  totalCredits: number;
  currentGpa: number | null;
  feasibility: GpaFeasibility;
  orientation: RoadmapOrientation;
  targetJobRole: string;
  /** Job roles to suggest while the student types. */
  roleOptions: string[];
  targetGpa: number;
  onSelectTerm: (code: string) => void;
  onSelectOrientation: (v: RoadmapOrientation) => void;
  onChangeRole: (v: string) => void;
  onChangeGpa: (v: number) => void;
  /** Sizing from the page; the goals scroll inside one pane. */
  className?: string;
  /** Pinned under the scrolling goals (actions). */
  footer?: ReactNode;
}

function GoalSection({
  step,
  title,
  value,
  children,
}: {
  step: number;
  title: string;
  value?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="px-4 py-3.5" aria-label={title}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold tracking-tight text-ink-primary">
          <span className="flex size-5 items-center justify-center rounded-sm bg-ink-primary text-[10px] font-semibold text-surface-page">
            {step}
          </span>
          {title}
        </h2>
        {value && <span className="min-w-0 truncate text-[12px] font-semibold text-brand-ink">{value}</span>}
      </div>
      <div className="mt-2.5">{children}</div>
    </section>
  );
}

/** A text field with a suggestion list: pick a suggested role or keep whatever the student types. */
function RoleCombobox({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const query = value.trim().toLowerCase();
  const matches = useMemo(() => {
    const list = query ? options.filter((o) => o.toLowerCase().includes(query)) : options;
    return list.filter((o) => o.toLowerCase() !== query).slice(0, 8);
  }, [options, query]);
  const showCustom = query.length > 0 && !options.some((o) => o.toLowerCase() === query);

  const pick = (role: string) => {
    onChange(role);
    setOpen(false);
  };

  return (
    <div className="relative mt-1">
      <input
        id="target-job-role"
        type="text"
        role="combobox"
        aria-expanded={open && matches.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setHighlight(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            setHighlight((h) => Math.min(h + 1, matches.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === 'Enter' && open && matches[highlight]) {
            e.preventDefault();
            pick(matches[highlight]);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        placeholder="Type or pick a role, e.g. Backend Engineer"
        className={cn(studentInputClass(), 'pr-8')}
      />
      <CaretDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
      {open && (matches.length > 0 || showCustom) && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Suggested roles"
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-md border border-line bg-white py-1 shadow-md"
        >
          {showCustom && (
            <li className="px-3 py-1.5 text-[11px] text-ink-subtle">Keep “{value.trim()}” as your own role, or pick one:</li>
          )}
          {matches.map((role, i) => (
            <li
              key={role}
              role="option"
              aria-selected={i === highlight}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(role);
              }}
              onMouseEnter={() => setHighlight(i)}
              className={cn(
                'cursor-pointer px-3 py-1.5 text-[13px] text-ink-secondary',
                i === highlight && 'bg-brand-soft text-brand-ink',
              )}
            >
              {role}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function StudyJourneyGoalCards({
  termOptions,
  recommendedTerm,
  activeTermCode,
  remainingCredits,
  passedCredits,
  totalCredits,
  currentGpa,
  feasibility,
  orientation,
  targetJobRole,
  roleOptions,
  targetGpa,
  onSelectTerm,
  onSelectOrientation,
  onChangeRole,
  onChangeGpa,
  className,
  footer,
}: Props) {
  const progressPct = totalCredits > 0 ? Math.min(100, Math.round((passedCredits / totalCredits) * 100)) : 0;
  const activeTerm = termOptions.find((t) => t.code === activeTermCode) ?? null;
  const termsLeft = Math.max(1, activeTerm?.termsFromNow ?? 1);
  const creditsPerTerm = remainingCredits > 0 ? Math.ceil(remainingCredits / termsLeft) : 0;
  const pace = paceOf(creditsPerTerm);
  const unreachable = feasibility.status === 'UNREALISTIC';

  return (
    <div className={cn(studentPaneClass, className)}>
      {/* Where the student stands: the numbers every goal below is measured against. */}
      <div className="shrink-0 border-b border-line-soft px-4 py-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className={studentEyebrowClass}>Your progress</p>
          <p className="text-[12px] font-semibold tabular-nums text-ink-primary">
            {passedCredits}
            <span className="font-normal text-ink-subtle">/{totalCredits} cr · {progressPct}%</span>
          </p>
        </div>
        <div className={cn(studentProgressTrackClass, 'mt-1.5')}>
          <div className={studentProgressFillClass} style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <div className={cn(studentPaneScrollClass, 'divide-y divide-line-soft')}>
        <GoalSection step={1} title="Graduate in">
          {/* Options show only the term code; pace and limits are summed up once, under the control. */}
          <select
            value={activeTermCode}
            onChange={(e) => onSelectTerm(e.target.value)}
            aria-label="Expected graduation semester"
            title={
              termOptions.length > 0
                ? `${termOptions[0].code} at the credit limit · ${termOptions[termOptions.length - 1].code} is the last term FPT allows`
                : undefined
            }
            className={studentSelectClass()}
          >
            {!activeTerm && activeTermCode && <option value={activeTermCode}>{activeTermCode}</option>}
            {termOptions.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.code}
              </option>
            ))}
          </select>
          <div className="mt-2 flex items-center justify-between gap-2 text-[12px] text-ink-muted">
            <span className="truncate">
              {termsLeft} {termsLeft === 1 ? 'term' : 'terms'} · ~{creditsPerTerm} cr/term
              {activeTerm?.recommended && <span className="text-emerald-700"> · best fit</span>}
              {activeTerm?.isDeadline && <span className="text-amber-700"> · last allowed</span>}
            </span>
            <span className={cn(studentTagClass, 'ring-1 ring-inset', pace.cls)}>{pace.label}</span>
          </div>
          {recommendedTerm && recommendedTerm.code !== activeTermCode && (
            <button
              type="button"
              onClick={() => onSelectTerm(recommendedTerm.code)}
              className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-subtle transition-colors hover:text-brand-ink"
            >
              <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
              Best fit: {recommendedTerm.code}
            </button>
          )}
        </GoalSection>

        <GoalSection step={2} title="Career direction">
          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Career orientation">
            {ORIENTATION_OPTIONS.map((opt) => {
              const Icon = ORIENTATION_ICONS[opt.value];
              const active = orientation === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectOrientation(opt.value)}
                  title={opt.hint}
                  className={cn(
                    'flex h-9 items-center gap-2 rounded-md border px-2.5 text-left text-[12px] font-semibold transition-colors',
                    active
                      ? 'border-brand bg-brand-soft text-brand-ink'
                      : 'border-line bg-white text-ink-secondary hover:border-brand/40',
                  )}
                >
                  <Icon className={cn('size-4 shrink-0', active ? 'text-brand' : 'text-ink-subtle')} aria-hidden />
                  <span className="truncate">{opt.short}</span>
                </button>
              );
            })}
          </div>

          <label htmlFor="target-job-role" className="mt-3 block text-[12px] font-medium text-ink-secondary">
            Target job role
          </label>
          <RoleCombobox value={targetJobRole} options={roleOptions} onChange={onChangeRole} />
        </GoalSection>

        <GoalSection
          step={3}
          title="Target GPA"
          value={
            <span className="tabular-nums">
              {currentGpa != null ? `${currentGpa.toFixed(2)} → ` : ''}
              {targetGpa.toFixed(1)}
            </span>
          }
        >
          <input
            type="range"
            min={5.0}
            max={9.5}
            step={0.1}
            value={targetGpa}
            onChange={(e) => onChangeGpa(Number(e.target.value))}
            aria-label="Target GPA"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-line accent-brand"
          />
          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            {GPA_PRESETS.map((p) => {
              const active = Math.abs(targetGpa - p.value) < 0.05;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => onChangeGpa(p.value)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-md border px-2 py-1 text-center transition-colors',
                    active ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-white text-ink-secondary hover:border-brand/40',
                  )}
                >
                  <span className="block text-[12px] font-semibold tabular-nums">≥ {p.label}</span>
                  <span className="block text-[10px] text-ink-subtle">{p.rank}</span>
                </button>
              );
            })}
          </div>
          <p
            className={cn(
              'mt-2.5 flex items-start gap-1.5 rounded-md border px-2.5 py-2 text-[12px] font-medium leading-snug',
              FEASIBILITY_TONE[feasibility.status],
            )}
            role="status"
          >
            {unreachable ? (
              <WarningCircle className="mt-0.5 size-3.5 shrink-0" weight="fill" aria-hidden />
            ) : (
              <CheckCircle className="mt-0.5 size-3.5 shrink-0" weight="fill" aria-hidden />
            )}
            <span>{feasibility.message}</span>
          </p>
        </GoalSection>
      </div>
      {footer}
    </div>
  );
}
