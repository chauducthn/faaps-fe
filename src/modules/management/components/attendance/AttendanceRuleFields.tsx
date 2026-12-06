import { defaultWarnAbsentSessions, maxAbsentSessions, type AttendanceRule } from '../../types/attendance';

/** The editable form of a rule: inputs keep the raw text so the admin can clear a box while typing. */
export interface RuleDraft {
  totalSessions: string;
  minAttendancePercent: string;
  warnAbsentSessions: string;
}

export const toDraft = (rule: AttendanceRule): RuleDraft => ({
  totalSessions: String(rule.totalSessions),
  minAttendancePercent: String(rule.minAttendancePercent),
  warnAbsentSessions: String(rule.warnAbsentSessions),
});

export const fromDraft = (d: RuleDraft): AttendanceRule => ({
  totalSessions: Number(d.totalSessions),
  minAttendancePercent: Number(d.minAttendancePercent),
  warnAbsentSessions: Number(d.warnAbsentSessions),
});

const inputClass =
  'h-9 w-full rounded-md border border-line bg-white px-3 text-sm tabular-nums text-ink-primary ' +
  'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15 disabled:bg-surface-page';

interface Props {
  draft: RuleDraft;
  onChange: (draft: RuleDraft) => void;
  disabled?: boolean;
  idPrefix: string;
}

/** Total sessions, minimum attendance and warning point, plus the number of absences these allow. */
export function AttendanceRuleFields({ draft, onChange, disabled, idPrefix }: Props) {
  const rule = fromDraft(draft);
  const complete =
    draft.totalSessions !== '' &&
    draft.minAttendancePercent !== '' &&
    rule.totalSessions > 0 &&
    rule.minAttendancePercent > 0;
  const maxAbsent = complete ? maxAbsentSessions(rule) : null;

  // The warning point follows the sessions and the minimum attendance (half of the allowed absences);
  // it can still be typed over afterwards.
  const change = (key: keyof RuleDraft, value: string) => {
    const next = { ...draft, [key]: value };
    if (key !== 'warnAbsentSessions') {
      const total = Number(next.totalSessions);
      const pct = Number(next.minAttendancePercent);
      if (next.totalSessions !== '' && next.minAttendancePercent !== '' && total > 0 && pct > 0) {
        next.warnAbsentSessions = String(defaultWarnAbsentSessions(total, pct));
      }
    }
    onChange(next);
  };

  const field = (
    key: keyof RuleDraft,
    label: string,
    hint: string,
    props: { min: number; max?: number; step?: number },
  ) => (
    <div className="min-w-0">
      <label htmlFor={`${idPrefix}-${key}`} className="mb-1 block text-xs font-semibold text-ink-primary">
        {label}
      </label>
      <input
        id={`${idPrefix}-${key}`}
        type="number"
        inputMode="numeric"
        value={draft[key]}
        disabled={disabled}
        onChange={(e) => change(key, e.target.value)}
        className={inputClass}
        {...props}
      />
      <p className="mt-1 text-[11px] text-ink-muted">{hint}</p>
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {field('totalSessions', 'Total sessions', 'Sessions in the course', { min: 1, max: 200 })}
        {field('minAttendancePercent', 'Minimum attendance (%)', 'e.g. 80', { min: 1, max: 100 })}
        {field('warnAbsentSessions', 'Warn at (absences)', 'Auto: half of the allowed absences. Emails the student from here', { min: 1 })}
      </div>
      <p className="rounded-lg bg-surface-page px-3 py-2 text-[13px] text-ink-muted">
        {maxAbsent === null ? (
          'Fill in the sessions and the minimum attendance to see how many absences are allowed.'
        ) : (
          <>
            A student may miss up to <strong className="tabular-nums text-ink-primary">{maxAbsent}</strong> session
            {maxAbsent === 1 ? '' : 's'}. Missing more fails the attendance condition.
          </>
        )}
      </p>
    </div>
  );
}
