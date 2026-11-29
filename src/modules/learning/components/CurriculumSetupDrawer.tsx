// Curriculum setup slide-over, opened from the gear in the student header on any page. Three tabs:
// Curriculum (major, curriculum, specialization and electives), Import (transcript) and Goals (Study Journey goals
// with the Generate roadmap / Improve with AI actions).
import { BookOpen, Target, UploadSimple } from '@phosphor-icons/react';
import { SlideOver } from '@/shared/components/layout/portal/SlideOver';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import {
  studentPrimaryButtonClass,
  studentSegmentClass,
  studentSegmentListClass,
} from '@/shared/components/learning/studentStyles';
import { cn } from '@/shared/lib/utils';
import { FlmPreferencesCard } from './FlmPreferencesCard';
import { MajorCurriculumCard } from './MajorCurriculumCard';
import { TranscriptImport } from './TranscriptImport';
import { StudyJourneyGoalActions } from './journey/StudyJourneyGoalActions';
import { StudyJourneyGoalCards } from './journey/StudyJourneyGoalCards';
import { useMyProfile } from '../hooks/queries/useStudentQueries';
import { useStudyJourneyGoals } from '../hooks/useStudyJourneyGoals';
import { useSetupDrawer, type SetupDrawerTab } from '../stores/useSetupDrawer';

const TABS: { key: SetupDrawerTab; label: string; icon: typeof BookOpen }[] = [
  { key: 'curriculum', label: 'Curriculum', icon: BookOpen },
  { key: 'import', label: 'Import', icon: UploadSimple },
  { key: 'goals', label: 'Goals', icon: Target },
];

const SUBTITLE: Record<SetupDrawerTab, string> = {
  curriculum: 'Major, curriculum, specialization and electives',
  import: 'Transcript import',
  goals: 'Study Journey goals and roadmap',
};

function CurriculumTab() {
  const { data: profile, isLoading, isError, refetch } = useMyProfile();
  if (isError) {
    return (
      <InlineAlert tone="error" title="Unable to load your academic profile" role="alert">
        <span className="flex flex-wrap items-center gap-2">
          Your major and curriculum settings could not be loaded.
          <button type="button" onClick={() => refetch()} className={studentPrimaryButtonClass}>
            Try again
          </button>
        </span>
      </InlineAlert>
    );
  }
  if (isLoading || !profile) {
    return (
      <div className="space-y-3">
        <div className="h-48 animate-pulse rounded-lg bg-white shadow-2xs" />
        <div className="h-56 animate-pulse rounded-lg bg-white shadow-2xs" />
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <MajorCurriculumCard profile={profile} compact />
      <FlmPreferencesCard majorCode={profile.majorCode} compact />
    </div>
  );
}

function GoalsTab() {
  const g = useStudyJourneyGoals();
  return (
    <StudyJourneyGoalCards
      termOptions={g.termOptions}
      recommendedTerm={g.recommendedTerm}
      activeTermCode={g.activeTermCode}
      remainingCredits={g.remainingCredits}
      passedCredits={g.passedCredits}
      totalCredits={g.totalCredits}
      currentGpa={g.currentGpa}
      feasibility={g.feasibility}
      orientation={g.orientation}
      targetJobRole={g.targetJobRole}
      roleOptions={g.roleOptions}
      targetGpa={g.targetGpa}
      onSelectTerm={g.setSelectedTermCode}
      onSelectOrientation={g.setOrientation}
      onChangeRole={g.setTargetJobRole}
      onChangeGpa={g.setTargetGpa}
      footer={
        <StudyJourneyGoalActions
          isSaving={g.isSaving}
          isGeneratingSystem={g.isGeneratingSystem}
          isGeneratingAi={g.isGeneratingAi}
          hasUnsavedChanges={g.hasUnsavedChanges}
          onSave={g.save}
          onGenerateSystem={g.generateSystem}
          onGenerateAi={g.generateAi}
        />
      }
    />
  );
}

export function CurriculumSetupDrawer() {
  const open = useSetupDrawer((s) => s.open);
  const tab = useSetupDrawer((s) => s.tab);
  const setTab = useSetupDrawer((s) => s.setTab);
  const setOpen = useSetupDrawer((s) => s.setOpen);

  return (
    <SlideOver open={open} onClose={() => setOpen(false)} title="Curriculum setup" subtitle={SUBTITLE[tab]}>
      <div className="space-y-4">
        <div className={cn(studentSegmentListClass, 'grid w-full grid-cols-3')} role="tablist" aria-label="Setup sections">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(studentSegmentClass(tab === key), 'justify-center gap-1.5')}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>

        <div role="tabpanel" aria-label={TABS.find((t) => t.key === tab)?.label}>
          {tab === 'curriculum' && <CurriculumTab />}
          {tab === 'import' && <TranscriptImport compact />}
          {tab === 'goals' && <GoalsTab />}
        </div>
      </div>
    </SlideOver>
  );
}
