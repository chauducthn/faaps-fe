// Student / Profile: FLM specialization combo (Sem 5+) and Sem 0 electives (English, Physical Education, Instrument).

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FloppyDisk as Save, SlidersHorizontal } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/shared/lib/apiError';
import { cn } from '@/shared/lib/utils';
import { studentAcademicService } from '@/modules/academic/services/studentAcademicService';
import { STUDENT_QUERY_KEYS } from '../hooks/queries/useStudentQueries';
import { formatComboLabels, formatEnglishLabel, formatInstrumentLabel, formatPeLabel } from './flmOptionFormatters';
import {
  studentLabelClass,
  studentPrimaryButtonClass,
  studentTagBrandClass,
} from '@/shared/components/learning/studentStyles';
import { StudentSelect } from './StudentSelect';

export function FlmPreferencesCard({
  majorCode,
  compact = false,
  className,
}: {
  majorCode?: string | null;
  compact?: boolean;
  className?: string;
}) {
  const queryClient = useQueryClient();
  const prefsQuery = useQuery({
    queryKey: [...STUDENT_QUERY_KEYS.all, 'flm-preferences', majorCode ?? null],
    queryFn: studentAcademicService.getFlmPreferences,
  });

  const [comboCode, setComboCode] = useState('');
  const [englishPrep, setEnglishPrep] = useState('');
  const [instrument, setInstrument] = useState('');
  const [physicalEd, setPhysicalEd] = useState('');

  const data = prefsQuery.data;
  useEffect(() => {
    if (!data) return;
    setComboCode(data.comboCode ?? '');
    setEnglishPrep(data.englishPrep ?? '');
    setInstrument(data.musicalInstrument ?? '');
    setPhysicalEd(data.physicalEducation ?? '');
  }, [data]);

  const selectedCombo = useMemo(
    () => (data?.combos ?? []).find((c) => c.code === comboCode),
    [data, comboCode],
  );
  const comboLabels = useMemo(() => formatComboLabels(data?.combos ?? []), [data?.combos]);

  const dirty =
    !!data &&
    (comboCode !== (data.comboCode ?? '') ||
      englishPrep !== (data.englishPrep ?? '') ||
      instrument !== (data.musicalInstrument ?? '') ||
      physicalEd !== (data.physicalEducation ?? ''));

  const save = useMutation({
    mutationFn: () =>
      studentAcademicService.saveFlmPreferences({
        comboCode: comboCode || null,
        englishPrep: englishPrep || null,
        musicalInstrument: instrument || null,
        physicalEducation: physicalEd || null,
      }),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: STUDENT_QUERY_KEYS.all });
      const overridden: string[] = [];
      if ((saved.comboCode ?? '') !== comboCode) overridden.push(`Combo (${saved.comboCode ?? 'none'})`);
      if ((saved.physicalEducation ?? '') !== physicalEd) overridden.push(`Physical Education (${saved.physicalEducation ?? 'none'})`);
      if ((saved.musicalInstrument ?? '') !== instrument) overridden.push(`Instrument (${saved.musicalInstrument ?? 'none'})`);
      if (overridden.length > 0) {
        toast.info(`Synced with your imported transcript: ${overridden.join(', ')}.`);
      } else {
        toast.success('FLM curriculum preferences saved.');
      }
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  return (
    <section className={cn('overflow-hidden rounded-lg border border-line bg-white shadow-2xs', className)}>
      <div
        className={`flex items-center justify-between gap-2 border-b border-line-soft ${
          compact ? 'px-4 py-3' : 'px-6 py-4'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
            <SlidersHorizontal className="size-[18px]" aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Specialization &amp; Electives</h2>
            <p className="text-xs text-ink-muted">Resolves Semester 0 &amp; Semester 5+ FLM placeholders.</p>
          </div>
        </div>
        {dirty && <span className={studentTagBrandClass}>Unsaved</span>}
      </div>

      <div className={compact ? 'space-y-3 p-4' : 'space-y-4 p-6'}>
        <div>
          <label htmlFor="flm-combo" className={studentLabelClass}>
            Specialization Combo (Sem 5 – 8) <span className="font-normal text-ink-subtle">(optional)</span>
          </label>
          <StudentSelect
            id="flm-combo"
            value={comboCode}
            disabled={prefsQuery.isLoading || (data?.combos?.length ?? 0) === 0}
            onChange={(e) => setComboCode(e.target.value)}
          >
            <option value="">
              {(data?.combos?.length ?? 0) === 0 ? 'No combos available' : 'Select specialization...'}
            </option>
            {(data?.combos ?? []).map((c) => (
              <option key={c.code} value={c.code}>
                {comboLabels.get(c.code) ?? c.code}
              </option>
            ))}
          </StudentSelect>
          {selectedCombo && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {selectedCombo.courses.map((course) => (
                <span
                  key={course.code}
                  title={course.name}
                  className={`${studentTagBrandClass} font-mono`}
                >
                  {course.code}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className={compact ? 'grid gap-3 grid-cols-1' : 'grid gap-4 sm:grid-cols-3'}>
          <div>
            <label htmlFor="flm-english" className={studentLabelClass}>
              Starting English Level (PEN)
            </label>
            <StudentSelect
              id="flm-english"
              value={englishPrep}
              disabled={prefsQuery.isLoading || (data?.englishOptions?.length ?? 0) === 0}
              onChange={(e) => setEnglishPrep(e.target.value)}
            >
              <option value="">
                {(data?.englishOptions?.length ?? 0) === 0 ? 'Not available' : 'Select level...'}
              </option>
              {(data?.englishOptions ?? []).map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {formatEnglishLabel(opt)}
                </option>
              ))}
            </StudentSelect>
          </div>

          <div>
            <label htmlFor="flm-pe" className={studentLabelClass}>
              Physical Education
            </label>
            <StudentSelect
              id="flm-pe"
              value={physicalEd}
              disabled={prefsQuery.isLoading || (data?.physicalEducationOptions?.length ?? 0) === 0}
              onChange={(e) => setPhysicalEd(e.target.value)}
            >
              <option value="">
                {(data?.physicalEducationOptions?.length ?? 0) === 0 ? 'Not available' : 'Select sport...'}
              </option>
              {(data?.physicalEducationOptions ?? []).map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {formatPeLabel(opt)}
                </option>
              ))}
            </StudentSelect>
          </div>

          <div>
            <label htmlFor="flm-instrument" className={studentLabelClass}>
              Instrument
            </label>
            <StudentSelect
              id="flm-instrument"
              value={instrument}
              disabled={prefsQuery.isLoading || (data?.instrumentOptions?.length ?? 0) === 0}
              onChange={(e) => setInstrument(e.target.value)}
            >
              <option value="">
                {(data?.instrumentOptions?.length ?? 0) === 0 ? 'Not available' : 'Select instrument...'}
              </option>
              {(data?.instrumentOptions ?? []).map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {formatInstrumentLabel(opt)}
                </option>
              ))}
            </StudentSelect>
          </div>
        </div>

        <div className="flex justify-end border-t border-line-soft pt-4">
          <button
            type="button"
            onClick={() => save.mutate()}
            disabled={!dirty || save.isPending}
            className={studentPrimaryButtonClass}
          >
            <Save className="size-4" aria-hidden />
            {save.isPending ? 'Saving...' : 'Save preferences'}
          </button>
        </div>
      </div>
    </section>
  );
}
