// Course Learning Plan / Grades: one row per graded part of the course syllabus. The student types their marks, sees
// the average and pass / fail at once, and saves; once every column has a mark the server writes the result to the
// transcript too.

import { useMemo, useState } from 'react';
import { ArrowCounterClockwise, Info, SpinnerGap, WarningCircle } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import { studentPrimaryButtonClass } from '@/shared/components/learning/studentStyles';
import type { CourseGradeSheet } from '../../../academic/services/studentAcademicService';
import { useCourseGrades, useSaveCourseGrades } from '../../hooks/queries/useLearningPlanQueries';
import { computeGrades, criteriaLabel, parseMark, type GradeStatus } from './courseGradeMath';
import { apiMessage } from '../../../../shared/lib/apiMessage';

const STATUS: Record<GradeStatus, { label: string; tone: 'success' | 'danger' | 'brand' | 'neutral' }> = {
  PASSED: { label: 'Passed', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'danger' },
  IN_PROGRESS: { label: 'In progress', tone: 'brand' },
  NOT_STARTED: { label: 'No marks yet', tone: 'neutral' },
};

const TRANSCRIPT_LABEL: Record<string, string> = {
  PASSED: 'Passed',
  FAILED: 'Failed',
  IN_PROGRESS: 'Studying',
  EXEMPTED: 'Exempted',
};

const fmtWeight = (w: number) => `${Number.isInteger(w) ? w : w.toFixed(1)}%`;

const toDraft = (sheet: CourseGradeSheet) =>
  Object.fromEntries(sheet.columns.map((c) => [c.key, c.score == null ? '' : String(c.score)]));

export function CourseGradesPanel({ courseId }: { courseId: string }) {
  const query = useCourseGrades(courseId);

  if (query.isLoading) {
    return (
      <div className="space-y-2 p-4 sm:p-5" aria-busy="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-9 animate-pulse rounded-md bg-line-soft" />
        ))}
      </div>
    );
  }
  if (query.isError || !query.data) {
    return (
      <p className="flex items-center justify-center gap-2 px-5 py-10 text-[13px] text-ink-muted">
        <WarningCircle className="size-4" aria-hidden /> Could not load the grade columns.
        <button type="button" onClick={() => query.refetch()} className="font-semibold text-brand-ink hover:underline">
          Try again
        </button>
      </p>
    );
  }
  // Remount the editor when the saved sheet changes, so the inputs start from what the server holds.
  return <GradesEditor key={`${courseId}-${query.data.updatedAt ?? 'new'}`} sheet={query.data} />;
}

function GradesEditor({ sheet }: { sheet: CourseGradeSheet }) {
  const save = useSaveCourseGrades(sheet.courseId);
  // Set when the rules refused a save because the course shares a term with a prerequisite: the student can
  // say it ran in the 3-week block after it.
  const [askBlock, setAskBlock] = useState(false);
  const [block, setBlock] = useState('');
  const [refusal, setRefusal] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>(() => toDraft(sheet));
  const saved = useMemo(() => toDraft(sheet), [sheet]);

  const marks = useMemo(
    () => Object.fromEntries(sheet.columns.map((c) => [c.key, parseMark(draft[c.key] ?? '')])),
    [draft, sheet.columns],
  );
  const invalid = sheet.columns.filter((c) => Number.isNaN(marks[c.key]));
  const dirty = sheet.columns.some((c) => (draft[c.key] ?? '') !== (saved[c.key] ?? ''));
  const result = computeGrades(sheet.columns, marks, sheet.passMark);
  // A finished course often has only its final mark (FAP exports no column marks): the transcript result is the
  // course result, and the columns are an optional breakdown.
  const finished = sheet.transcriptStatus === 'PASSED' || sheet.transcriptStatus === 'FAILED' || sheet.transcriptStatus === 'EXEMPTED';
  const showTranscriptResult = finished && result.status === 'NOT_STARTED';
  const status = showTranscriptResult
    ? STATUS[sheet.transcriptStatus === 'FAILED' ? 'FAILED' : 'PASSED']
    : STATUS[result.status];
  // Decided from what is saved, not what is being typed, so the text does not change under the student's cursor.
  const onlyFinalMark = finished && sheet.fromSyllabus && sheet.columns.every((c) => c.score == null);
  const replacesTranscript =
    finished &&
    result.complete &&
    result.average != null &&
    sheet.transcriptScore != null &&
    Math.abs(result.average - sheet.transcriptScore) >= 0.05;

  const onSave = async () => {
    if (invalid.length > 0) return;
    const scores = Object.fromEntries(sheet.columns.map((c) => [c.key, marks[c.key] as number | null]));
    setRefusal(null);
    const next = await save
      .mutateAsync({ scores, block: block || null })
      .catch((error: unknown) => {
        const message = apiMessage(error);
        setRefusal(message);
        if (/3-week block/i.test(message)) setAskBlock(true);
        return null;
      });
    if (!next) return;
    toast.success(
      next.syncedToTranscript
        ? `Marks saved. ${next.courseCode} is now ${next.status === 'PASSED' ? 'passed' : 'failed'} in your transcript.`
        : 'Marks saved.',
    );
  };

  return (
    <div>
      {!sheet.fromSyllabus && (
        <p className="flex items-start gap-1.5 border-b border-line-soft bg-surface-sunken px-4 py-2.5 text-[12px] text-ink-muted sm:px-5">
          <Info className="mt-px size-3.5 shrink-0" aria-hidden />
          This course has no grading structure in its syllabus, so only the overall final mark is recorded.
        </p>
      )}

      {/* Fixed layout so the table always fits its column: long names wrap, the mark inputs stay in view. */}
      <div>
        <table className="w-full table-fixed text-[13px]">
          <colgroup>
            <col />
            <col className="w-16" />
            <col className="w-16" />
            <col className="w-[5.5rem]" />
          </colgroup>
          <thead>
            <tr className="border-b border-line-soft text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-subtle">
              <th scope="col" className="px-4 py-2 font-semibold sm:px-5">Assessment</th>
              <th scope="col" className="px-2 py-2 text-right font-semibold">Weight</th>
              <th scope="col" className="px-2 py-2 text-right font-semibold" title="Criteria">Min</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Mark</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {sheet.columns.map((c) => {
              const bad = Number.isNaN(marks[c.key]);
              const failing = result.failingKeys.has(c.key);
              return (
                <tr key={c.key}>
                  <td className="px-4 py-1.5 sm:px-5">
                    <span className="line-clamp-2 font-medium break-words text-ink-primary" title={c.name}>
                      {c.name}
                      {c.finalExam && (
                        <span className="ml-1.5 inline-block rounded-sm bg-surface-page px-1 py-px align-middle text-[10px] font-semibold text-ink-muted ring-1 ring-inset ring-line">
                          Final
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="px-2 py-1.5 text-right tabular-nums text-ink-secondary">{fmtWeight(c.weight)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums text-ink-muted">{criteriaLabel(c)}</td>
                  <td className="px-3 py-1.5 text-right">
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Mark for ${c.name}`}
                      aria-invalid={bad || failing}
                      value={draft[c.key] ?? ''}
                      placeholder="—"
                      disabled={save.isPending}
                      onChange={(e) => setDraft((d) => ({ ...d, [c.key]: e.target.value }))}
                      className={cn(
                        'h-8 w-16 rounded-md border bg-white px-2 text-right text-[13px] tabular-nums text-ink-primary transition-colors',
                        'placeholder:text-ink-subtle focus:outline-none focus:ring-2',
                        bad
                          ? 'border-red-500 focus:ring-red-500/20'
                          : failing
                            ? 'border-red-400 text-red-700 focus:ring-red-500/20'
                            : 'border-line focus:border-brand focus:ring-brand/15',
                      )}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="border-t border-line-soft bg-surface-sunken px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-subtle">
              {showTranscriptResult ? 'Final result' : result.complete ? 'Average' : 'Average so far'}
            </span>
            <span className="text-xl font-semibold tabular-nums tracking-tight text-ink-primary">
              {showTranscriptResult
                ? sheet.transcriptScore == null
                  ? '—'
                  : sheet.transcriptScore.toFixed(2)
                : result.average == null
                  ? '—'
                  : result.average.toFixed(2)}
            </span>
            <span className="text-[12px] text-ink-muted">pass mark {sheet.passMark}</span>
            <StatusPill tone={status.tone}>{status.label}</StatusPill>
          </div>
          <div className="flex items-center gap-2">
            {askBlock && (
              <label className="flex items-center gap-1.5 text-[12px] text-ink-muted">
                Block
                <select
                  value={block}
                  onChange={(e) => setBlock(e.target.value)}
                  aria-label="Block the course ran in"
                  className="h-9 rounded-md border border-line bg-white px-2 text-[12px] text-ink-primary focus:border-brand focus:outline-none"
                >
                  <option value="">Main term (10W)</option>
                  <option value="BLOCK_5W">5W half-term</option>
                  <option value="BLOCK_3W">3W after the main term</option>
                </select>
              </label>
            )}
            {dirty && (
              <button
                type="button"
                onClick={() => setDraft(saved)}
                disabled={save.isPending}
                aria-label="Undo unsaved marks"
                title="Undo unsaved marks"
                className="inline-flex size-9 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary"
              >
                <ArrowCounterClockwise className="size-4" aria-hidden />
              </button>
            )}
            <button
              type="button"
              onClick={onSave}
              disabled={(!dirty && !askBlock) || invalid.length > 0 || save.isPending}
              className={studentPrimaryButtonClass}
            >
              {save.isPending && <SpinnerGap className="size-4 animate-spin" aria-hidden />}
              Save marks
            </button>
          </div>
        </div>

        {(invalid.length > 0 || result.issues.length > 0 || (!finished && result.neededOnFinal != null) || replacesTranscript) && (
          <ul className="mt-2 space-y-0.5 text-[12px]">
            {invalid.length > 0 && <li className="text-red-700">Marks are numbers from 0 to 10.</li>}
            {result.issues.map((issue) => (
              <li key={issue} className="text-red-700">
                {issue}
              </li>
            ))}
            {replacesTranscript && (
              <li className="text-amber-700">
                Your column marks give {result.average?.toFixed(2)}, the transcript says {sheet.transcriptScore?.toFixed(2)}.
                Saving replaces the transcript mark.
              </li>
            )}
            {!finished && result.neededOnFinal != null && (
              <li className={result.neededOnFinal > 10 ? 'text-red-700' : 'text-ink-secondary'}>
                {result.neededOnFinal > 10
                  ? 'The pass mark can no longer be reached with the final exam.'
                  : `To pass, the final exam needs at least ${result.neededOnFinal.toFixed(2)}.`}
              </li>
            )}
          </ul>
        )}

        {(refusal || (sheet.transcriptIssues?.length ?? 0) > 0) && (
          <div className="mt-2 rounded-md bg-red-50 px-2.5 py-2 text-[12px] text-red-700" role="alert">
            {refusal && <p>Not saved: {refusal}</p>}
            {!refusal &&
              sheet.transcriptIssues?.map((issue) => (
                <p key={issue}>The recorded result breaks a rule: {issue}</p>
              ))}
          </div>
        )}

        <p className="mt-2 text-[12px] text-ink-muted">
          Transcript:{' '}
          {sheet.transcriptStatus ? (
            <span className="font-medium text-ink-secondary">
              {TRANSCRIPT_LABEL[sheet.transcriptStatus] ?? sheet.transcriptStatus}
              {sheet.transcriptScore != null && ` · ${sheet.transcriptScore}`}
            </span>
          ) : (
            'not recorded yet'
          )}
          {' · '}
          {onlyFinalMark
            ? 'only the final mark is recorded; column marks are optional.'
            : finished
              ? 'saving every column updates it.'
              : 'updated automatically once every column has a mark.'}
        </p>
      </div>
    </div>
  );
}
