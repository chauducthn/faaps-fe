// Student / Curriculum: 3-tab workspace (Curriculum Courses | Course Pool | Major & Electives)
import { useState } from 'react';
import { BookOpen, SlidersHorizontal, Stack } from '@phosphor-icons/react';
import { FlmPreferencesCard } from '../components/FlmPreferencesCard';
import { MajorCurriculumCard } from '../components/MajorCurriculumCard';
import { StudentCurriculumCoursesCard } from '../components/StudentCurriculumCoursesCard';
import { TranscriptImport } from '../components/TranscriptImport';
import { useMyProfile } from '../hooks/queries/useStudentQueries';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { studentPrimaryButtonClass, studentTabClass, studentTabListClass } from '@/shared/components/learning/studentStyles';

type CurriculumTab = 'courses' | 'pool' | 'setup';

const TABS: { key: CurriculumTab; label: string; icon: typeof BookOpen }[] = [
  { key: 'courses', label: 'Curriculum Courses', icon: BookOpen },
  { key: 'pool', label: 'Course Pool', icon: Stack },
  { key: 'setup', label: 'Major & Electives', icon: SlidersHorizontal },
];

export default function StudentCurriculum() {
  const { data: profile, isLoading, isError, refetch } = useMyProfile();
  const [tab, setTab] = useState<CurriculumTab>('courses');

  const tabSwitcher = (
    <div role="tablist" aria-label="Curriculum sections" className={studentTabListClass}>
      {TABS.map(({ key, label, icon: Icon }) => {
        const active = tab === key;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => setTab(key)}
            className={studentTabClass(active)}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );

  const setupPanel = (
    <aside className="h-full min-h-0 overflow-y-auto pr-0.5">
      <div className="space-y-3 pb-1">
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
        <TranscriptImport compact />
      </div>
    </aside>
  );

  return (
    <div className="flex w-full flex-col gap-3 lg:h-[calc(100vh-116px)] lg:overflow-hidden">
      <div className="min-h-0 flex-1">
        <StudentCurriculumCoursesCard
          topRightSlot={tabSwitcher}
          rightPanelMode={tab === 'pool' ? 'pool' : tab === 'setup' ? 'setup' : 'info'}
          setupPanel={setupPanel}
          onSwitchRightPanel={(mode) => setTab(mode === 'pool' ? 'pool' : mode === 'setup' ? 'setup' : 'courses')}
        />
      </div>
    </div>
  );
}
