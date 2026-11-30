// Student first-login setup: a blocking modal that walks a new student through
// the two things FAAPS cannot work without:
//   1. Academic Setup  — Major & Curriculum (required) + Specialization & Electives (required)
//   2. Import Transcript (.xlsx) — optional
//
// The modal opens on the first student login and cannot be dismissed until both
// required fields are saved. It is rendered by StudentLayout, so it appears right
// away on whatever page the student lands on.

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle, FileXls, GraduationCap, SpinnerGap as Loader2, SlidersHorizontal,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/shared/lib/apiError';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { studentAcademicService } from '@/modules/academic/services/studentAcademicService';
import { useMyProfile, STUDENT_QUERY_KEYS } from '@/modules/learning/hooks/queries/useStudentQueries';
import { MajorCurriculumCard } from '@/modules/learning/components/MajorCurriculumCard';
import { FlmPreferencesCard } from '@/modules/learning/components/FlmPreferencesCard';
import { TranscriptImport } from '@/modules/learning/components/TranscriptImport';
import { cn } from '@/shared/lib/utils';

type StepKey = 'academic' | 'transcript';

const STEPS: { key: StepKey; label: string; icon: typeof GraduationCap }[] = [
  { key: 'academic', label: 'Academic Setup', icon: GraduationCap },
  { key: 'transcript', label: 'Import Transcript', icon: FileXls },
];

export function StudentOnboardingModal() {
  const queryClient = useQueryClient();
  const { data: profile, isLoading, isError } = useMyProfile();
  const [step, setStep] = useState<StepKey>('academic');
  const [done, setDone] = useState(false);

  const flmPreferences = useQuery({
    queryKey: [...STUDENT_QUERY_KEYS.all, 'flm-preferences', profile?.majorCode ?? null],
    queryFn: studentAcademicService.getFlmPreferences,
    enabled: !!profile?.majorCode,
  });

  /** The student must have a transcript before the setup can be finished. */
  const transcript = useQuery({
    queryKey: [...STUDENT_QUERY_KEYS.all, 'transcript'],
    queryFn: studentAcademicService.transcript,
  });

  /** The specialization step is done once the student saved a combo or an elective. */
  const specializationDone = useMemo(() => {
    const data = flmPreferences.data;
    if (!data) return false;
    return !!(data.comboCode || data.englishPrep || data.musicalInstrument || data.physicalEducation);
  }, [flmPreferences.data]);

  const majorDone = !!profile?.curriculumVersionId;
  const transcriptDone = (transcript.data?.length ?? 0) > 0;

  const complete = useMutation({
    mutationFn: () => studentAcademicService.completeOnboarding(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: STUDENT_QUERY_KEYS.all });
      toast.success('Your setup is complete. Welcome to FAAPS!');
      setDone(true);
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  // Nothing to do for a student that finished the setup, or while the profile loads.
  if (isLoading || done || profile?.onboardingCompleted) return null;

  const canFinish = majorDone && specializationDone && transcriptDone;

  return (
    <Modal open onClose={() => {}} title="Set up your study plan" className="max-w-[880px]">
      <ModalHeader
        title="Set up your study plan"
        description="FAAPS needs your academic setup and your transcript before it can build your roadmap. All three steps are required."
        icon={<GraduationCap />}
        tone="brand"
        actions={
          <div role="tablist" aria-label="Setup steps" className="inline-flex items-center gap-0.5 rounded-lg border border-line bg-surface-page p-0.5">
            {STEPS.map(({ key, label, icon: Icon }) => {
              const active = key === step;
              const isDone = key === 'academic' ? majorDone && specializationDone : transcriptDone;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStep(key)}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition-colors',
                    active
                      ? 'bg-brand text-white shadow-2xs [&>svg]:text-white'
                      : 'text-ink-muted hover:bg-surface-hover hover:text-ink-primary',
                  )}
                >
                  {isDone ? (
                    <CheckCircle className="size-4" weight="fill" aria-hidden />
                  ) : (
                    <Icon className="size-4" aria-hidden />
                  )}
                  {label}
                </button>
              );
            })}
          </div>
        }
      />

      <ModalBody>
        {isError && (
          <InlineAlert tone="error" role="alert" className="mb-4">
            Your student profile could not be loaded, so the setup cannot be prepared. Please reload the page.
          </InlineAlert>
        )}

        {step === 'academic' && profile && (
          <div className="space-y-3">
            {!majorDone && (
              <InlineAlert tone="warning" role="note">
                Choose your major &amp; curriculum first — the specialization options depend on it.
              </InlineAlert>
            )}
            {/* Both cards stretch to the same height so their borders line up. */}
            <div className="grid gap-4 md:grid-cols-2 md:items-stretch">
              <MajorCurriculumCard profile={profile} compact className="h-full" />
              <FlmPreferencesCard majorCode={profile.majorCode} compact className="h-full" />
            </div>
          </div>
        )}

        {step === 'transcript' && (
          <div className="space-y-3">
            {!transcriptDone && (
              <InlineAlert tone="warning" role="note">
                Import your FPTU transcript (.xlsx) so FAAPS can compute your GPA, credits and current semester.
              </InlineAlert>
            )}
            <TranscriptImport compact />
          </div>
        )}
      </ModalBody>

      <ModalFooter
        start={
          <span className="text-xs text-ink-muted">
            {canFinish
              ? 'Everything is saved. You can finish the setup now.'
              : 'Complete every step to unlock FAAPS.'}
          </span>
        }
      >
        {step === 'transcript' && (
          <button type="button" onClick={() => setStep('academic')} className={modalButtonClass('secondary')}>
            Back
          </button>
        )}
        {step === 'academic' && (
          <button type="button" onClick={() => setStep('transcript')} className={modalButtonClass('secondary')}>
            Import transcript
          </button>
        )}
        <button
          type="button"
          onClick={() => complete.mutate()}
          disabled={!canFinish || complete.isPending}
          title={canFinish ? undefined : 'Save your major, curriculum, electives (combo is optional), and import your transcript first'}
          className={modalButtonClass('primary')}
        >
          {complete.isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Finish setup
        </button>
      </ModalFooter>
    </Modal>
  );
}
