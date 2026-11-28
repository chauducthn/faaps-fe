// Student / Profile: auto-extracts cohort from the Student ID (e.g. SE182965 -> K18)
// and offers matching active curriculums for that cohort.

import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FloppyDisk as Save, GraduationCap } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/shared/lib/apiError';
import { cn } from '@/shared/lib/utils';
import { studentAcademicService } from '@/modules/academic/services/studentAcademicService';
import { useCurriculumChoices } from '@/modules/auth/hooks/queries/useStudentOnboarding';
import { parseStudentId } from '@/modules/management/utils/accountRules';
import type { StudentProfile } from '../../advising/types/advising';
import { STUDENT_QUERY_KEYS } from '../hooks/queries/useStudentQueries';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import {
  studentLabelClass,
  studentPrimaryButtonClass,
  studentTagBrandClass,
} from '@/shared/components/learning/studentStyles';
import { StudentSelect } from './StudentSelect';

function saveErrorMessage(error: unknown): string {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  const message = axios.isAxiosError(error) ? (error.response?.data as { message?: string } | undefined)?.message : undefined;
  if (message) return message;
  if (status === 409) return 'Your transcript already has grades, so only the Academic Office can change your curriculum.';
  if (status === 404) return 'This curriculum is no longer available. Reload the page and choose another one.';
  return apiErrorMessage(error);
}

export function MajorCurriculumCard({
  profile,
  compact = false,
  className,
}: {
  profile: StudentProfile;
  compact?: boolean;
  className?: string;
}) {
  const queryClient = useQueryClient();
  const choices = useCurriculumChoices();
  const current = profile.curriculumVersionId ?? '';
  const [curriculumId, setCurriculumId] = useState(current);
  const [error, setError] = useState<string | null>(null);

  const detected = useMemo(() => parseStudentId(profile.studentCode ?? ''), [profile.studentCode]);
  const detectedCohort = detected?.cohort ?? null;

  useEffect(() => {
    setCurriculumId(current);
    setError(null);
  }, [current]);

  const filteredChoices = useMemo(() => {
    const all = choices.data ?? [];
    if (!detectedCohort) return all;
    const matched = all.filter(
      (item) => item.version.toUpperCase() === detectedCohort.toUpperCase() || item.id === current,
    );
    return matched.length > 0 ? matched : all;
  }, [choices.data, detectedCohort, current]);

  const groups = useMemo(() => {
    const byMajor = new Map<string, { label: string; items: typeof filteredChoices }>();
    for (const item of filteredChoices) {
      const entry = byMajor.get(item.majorCode) ?? { label: `${item.majorCode} - ${item.majorName}`, items: [] };
      entry.items.push(item);
      byMajor.set(item.majorCode, entry);
    }
    return [...byMajor.values()];
  }, [filteredChoices]);

  const save = useMutation({
    mutationFn: () => studentAcademicService.changeCurriculum(curriculumId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: STUDENT_QUERY_KEYS.all });
      toast.success('Your major and curriculum were saved.');
    },
    onError: (err) => setError(saveErrorMessage(err)),
  });

  const isSet = !!current;

  return (
    <section className={cn('overflow-hidden rounded-lg border border-line bg-white shadow-2xs', className)}>
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b border-line-soft ${
          compact ? 'px-4 py-3' : 'px-6 py-4'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20">
            <GraduationCap className="size-[18px]" aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Major &amp; Curriculum</h2>
            <p className="text-xs text-ink-muted">Matched to your cohort from Student ID.</p>
          </div>
        </div>
        {detectedCohort && (
          <span className={studentTagBrandClass}>
            Cohort {detectedCohort} · {detected?.code}
          </span>
        )}
      </div>

      <div className={compact ? 'space-y-3 p-4' : 'space-y-4 p-6'}>
        {!isSet && (
          <InlineAlert tone="warning" role="note">
            You have not chosen your major yet. Choose it so your progress and study plan can be built.
          </InlineAlert>
        )}

        <div>
          <label htmlFor="profile-curriculum" className={studentLabelClass}>
            Major / Curriculum
          </label>
          <StudentSelect
            id="profile-curriculum"
            value={curriculumId}
            onChange={(e) => {
              setCurriculumId(e.target.value);
              setError(null);
            }}
            disabled={choices.isLoading}
          >
            <option value="">{choices.isLoading ? 'Loading...' : 'Select major...'}</option>
            {groups.map((group) =>
              group.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {detectedCohort ? item.name : `${item.name} (${item.version})`}
                </option>
              )),
            )}
          </StudentSelect>
          <p className="mt-1.5 text-xs text-ink-subtle">
            {detectedCohort
              ? `Filtered automatically for cohort ${detectedCohort} from your Student ID. Editable until grades are recorded.`
              : 'Editable until grades are recorded.'}
          </p>
          {choices.isError && <p className="mt-1 text-xs text-red-600">Could not load curriculums. Please reload.</p>}
        </div>

        {error && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end border-t border-line-soft pt-4">
          <button
            type="button"
            onClick={() => save.mutate()}
            disabled={!curriculumId || curriculumId === current || save.isPending}
            className={studentPrimaryButtonClass}
          >
            <Save className="size-4" aria-hidden />
            {save.isPending ? 'Saving...' : isSet ? 'Update' : 'Save'}
          </button>
        </div>
      </div>
    </section>
  );
}
