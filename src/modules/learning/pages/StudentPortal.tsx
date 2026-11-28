// Student dashboard: a summary bar with the key metrics and a two-column card grid below it.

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
import {
  useMyAdvisingRequests,
  useMyAdvisor,
  useMyAppointments,
  useMyProfile,
  useMyProgress,
} from '../hooks/queries/useStudentQueries';
import { AdvisorInfoCard } from '../components/AdvisorInfoCard';
import { ProgressSummary } from '../components/ProgressSummary';
import { RecentRequestsCard } from '../components/RecentRequestsCard';
import { UpcomingAppointmentCard } from '../components/UpcomingAppointmentCard';
import { studentPrimaryButtonClass, studentSecondaryButtonClass } from '@/shared/components/learning/studentStyles';

export default function StudentPortal() {
  const user = useAuth((s) => s.user);
  const openProfile = useOpenProfile();
  const profileQuery = useMyProfile();
  const advisorQuery = useMyAdvisor();
  const progressQuery = useMyProgress();
  const appointmentsQuery = useMyAppointments();
  const requestsQuery = useMyAdvisingRequests();
  const displayName = useIdentityProfile().data?.fullName || user?.fullName || 'Student';
  const profile = profileQuery.data;

  const quickActions = [
    { to: '/student/ai-chat', label: 'AI Chat', icon: BotMessageSquare, primary: true },
    { to: '/student/study-journey', label: 'Roadmap', icon: Route, primary: false },
    { to: '/student/appointments', label: 'Book Slot', icon: CalendarClock, primary: false },
    { to: '/student/advising-requests', label: 'Ask Advisor', icon: MessageSquareText, primary: false },
  ];

  return (
    <div className="flex w-full flex-col gap-4 pb-4">
      <section aria-label="Dashboard" className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">Student Overview</p>
            <h1 className="mt-1 truncate text-xl font-semibold tracking-tight text-ink-primary">
              Welcome back, {displayName}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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

        {profile?.studentCode && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            <span className="font-mono text-ink-secondary">{profile.studentCode}</span>
            {profile.majorCode && <span>{profile.majorCode}</span>}
            {profile.cohort && <span>{profile.cohort}</span>}
            {profile.currentSemester && <span>Sem {profile.currentSemester}</span>}
          </p>
        )}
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

      <ProgressSummary progress={progressQuery.data} isLoading={progressQuery.isLoading} />

      <div className="grid items-stretch gap-4 lg:grid-cols-3">
        <AdvisorInfoCard advisor={advisorQuery.data} />
        <UpcomingAppointmentCard appointments={appointmentsQuery.data} isLoading={appointmentsQuery.isLoading} />
        <RecentRequestsCard requests={requestsQuery.data} isLoading={requestsQuery.isLoading} />
      </div>
    </div>
  );
}
