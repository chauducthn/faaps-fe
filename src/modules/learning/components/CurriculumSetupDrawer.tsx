// Curriculum setup slide-over, opened from the gear in the student header on any page:
// major & curriculum, electives, and transcript import in one place.
import { useEffect, useRef } from 'react';
import { SlideOver } from '@/shared/components/layout/portal/SlideOver';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { studentEyebrowClass, studentPrimaryButtonClass } from '@/shared/components/learning/studentStyles';
import { FlmPreferencesCard } from './FlmPreferencesCard';
import { MajorCurriculumCard } from './MajorCurriculumCard';
import { TranscriptImport } from './TranscriptImport';
import { useMyProfile } from '../hooks/queries/useStudentQueries';
import { useSetupDrawer } from '../stores/useSetupDrawer';

export function CurriculumSetupDrawer() {
  const open = useSetupDrawer((s) => s.open);
  const focus = useSetupDrawer((s) => s.focus);
  const setOpen = useSetupDrawer((s) => s.setOpen);
  const { data: profile, isLoading, isError, refetch } = useMyProfile();
  const importRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open || focus !== 'import') return;
    // After the panel has rendered.
    const id = window.setTimeout(() => importRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60);
    return () => window.clearTimeout(id);
  }, [open, focus]);

  return (
    <SlideOver
      open={open}
      onClose={() => setOpen(false)}
      title="Curriculum setup"
      subtitle="Major, electives and transcript"
    >
      <div className="space-y-5">
        <section aria-label="Major and electives" className="space-y-3">
          <p className={studentEyebrowClass}>Major &amp; electives</p>
          {isError ? (
            <InlineAlert tone="error" title="Unable to load your academic profile" role="alert">
              <span className="flex flex-wrap items-center gap-2">
                Your major and curriculum settings could not be loaded.
                <button type="button" onClick={() => refetch()} className={studentPrimaryButtonClass}>
                  Try again
                </button>
              </span>
            </InlineAlert>
          ) : isLoading || !profile ? (
            <div className="space-y-3">
              <div className="h-48 animate-pulse rounded-lg bg-white shadow-2xs" />
              <div className="h-56 animate-pulse rounded-lg bg-white shadow-2xs" />
            </div>
          ) : (
            <>
              <MajorCurriculumCard profile={profile} compact />
              <FlmPreferencesCard majorCode={profile.majorCode} compact />
            </>
          )}
        </section>

        <section ref={importRef} aria-label="Import transcript" className="scroll-mt-4 space-y-3">
          <p className={studentEyebrowClass}>Transcript</p>
          <TranscriptImport compact />
        </section>
      </div>
    </SlideOver>
  );
}
