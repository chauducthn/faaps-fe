// Student dashboard, one viewport tall on desktop: greeting with shortcuts and the assigned advisor, key metrics,
// then the academic transcript filling the rest (it scrolls inside its own card).

import { Link } from 'react-router';
import {
  Robot as BotMessageSquare,
  CalendarDot as CalendarClock,
  ChatCircleText as MessageSquareText,
  Path as Route,
} from '@phosphor-icons/react';
import { useAuth } from '../../auth/stores/useAuth';
import { useIdentityProfile } from '@/shared/hooks/useIdentityProfile';
import { useOpenProfile } from '@/shared/components/layout/portal/profileDrawerContext';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { useMyAdvisor, useMyProfile, useMyProgress } from '../hooks/queries/useStudentQueries';
import { AdvisorChip } from '../components/AdvisorChip';
import { ProgressSummary } from '../components/ProgressSummary';
import { StudentTranscriptSection } from '../components/StudentTranscriptSection';
import { cn } from '@/shared/lib/utils';
import {
  studentPrimaryButtonClass,
  studentSecondaryButtonClass,
  studentWorkspaceClass,
  studentWorkspaceGridClass,
} from '@/shared/components/learning/studentStyles';

export default function StudentPortal() {
  const user = useAuth((s) => s.user);
  const openProfile = useOpenProfile();
  const profileQuery = useMyProfile();
  const advisorQuery = useMyAdvisor();
  const progressQuery = useMyProgress();
  const displayName = useIdentityProfile().data?.fullName || user?.fullName || 'Student';
  const profile = profileQuery.data;

  const quickActions = [
    { to: '/student/ai-chat', label: 'AI Chat', icon: BotMessageSquare, primary: true },
    { to: '/student/study-journey', label: 'Roadmap', icon: Route, primary: false },
    { to: '/student/appointments', label: 'Book Slot', icon: CalendarClock, primary: false },
    { to: '/student/appointments?tab=tickets', label: 'Ask Advisor', icon: MessageSquareText, primary: false },
  ];

  return (
    <div className={studentWorkspaceClass}>
      <section aria-label="Dashboard" className="shrink-0">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">Student Overview</p>
            <h1 className="mt-1 truncate text-xl font-semibold tracking-tight text-ink-primary">
              Welcome back, {displayName}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AdvisorChip advisor={advisorQuery.data} />
            {quickActions.map(({ to, label, icon: Icon, primary }) => (
              <Link
                key={to}
                to={to}
                className={primary ? studentPrimaryButtonClass : studentSecondaryButtonClass}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {profile && !profile.curriculumVersionId && (
        <InlineAlert tone="info" title="Set up your study plan" role="status">
          <span className="flex flex-wrap items-center gap-2">
            Choose your major &amp; curriculum in My Profile to unlock your progress and study plan.
            <button type="button" onClick={openProfile} className="font-semibold underline underline-offset-2">
              Go to Profile
            </button>
          </span>
        </InlineAlert>
      )}

      {profileQuery.isError && (
        <InlineAlert tone="error" title="Unable to load your academic profile" role="alert">
          <span className="flex flex-wrap items-center gap-2">
            The academic profile could not be loaded. Your other cards still work.
            <button
              type="button"
              onClick={() => profileQuery.refetch()}
              className="font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          </span>
        </InlineAlert>
      )}

      <div className="shrink-0">
        <ProgressSummary progress={progressQuery.data} isLoading={progressQuery.isLoading} />
      </div>

      <div className={cn(studentWorkspaceGridClass, 'lg:grid-rows-[minmax(0,1fr)]')}>
        <StudentTranscriptSection className="lg:h-full" />
      </div>
    </div>
  );
}
