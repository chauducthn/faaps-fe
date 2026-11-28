// Students to Advise (Flow 3 — passive advising).
//
// Moderators import attendance per semester; the system flags advisees with high absence, low GPA or failed
// courses. Here the advisor picks a semester, reviews why each student was flagged and reaches out: an online or
// offline meeting, an email (AI can draft it), or an acknowledgement.

import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle,
  MagnifyingGlass,
  UserCircleMinus,
  UsersThree,
  Warning,
  WarningOctagon,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { apiMessage } from '@/shared/lib/apiMessage';
import { StatusPill } from '@/shared/components/ui/StatusPill';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { AdminStatTile } from '@/modules/management/components/AdminStatTile';
import { studentEyebrowClass, studentInputClass, studentSelectClass } from '@/shared/components/learning/studentStyles';
import { useOutreachSemesters, useOutreachStudents } from '../hooks/queries/useOutreach';
import { advisorService, type AdvisorStudentDetail } from '../services/advisorService';
import { Student360Modal } from '../components/Student360Modal';
import type { AtRiskStudent, RiskReason } from '../types/at-risk';
import { OutreachDetailPanel, type OutreachAction } from '../components/outreach/OutreachDetailPanel';
import { AcknowledgeModal, EmailOutreachModal, ScheduleOutreachModal } from '../components/outreach/OutreachActionModals';
import { RISK_LEVEL, RISK_REASON, isRecentlyContacted, relativeDays } from '../components/outreach/outreachFormat';

type ReasonFilter = 'ALL' | RiskReason | 'NOT_CONTACTED';

const REASON_TABS: { value: ReasonFilter; label: string }[] = [
  { value: 'ALL', label: 'All flagged' },
  { value: 'NOT_CONTACTED', label: 'Not contacted' },
  { value: 'HIGH_ABSENCE', label: 'High absence' },
  { value: 'LOW_GPA', label: 'Low GPA' },
  { value: 'FAILED_COURSES', label: 'Failed courses' },
];

export default function AdvisorOutreach() {
  const semesters = useOutreachSemesters();
  const [semesterId, setSemesterId] = useState<string>('');
  const [reason, setReason] = useState<ReasonFilter>('ALL');
  const [level, setLevel] = useState('');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [action, setAction] = useState<OutreachAction | null>(null);
  const [profile, setProfile] = useState<AdvisorStudentDetail | null>(null);

  // Default to the newest semester that has imported attendance, else the current one, else every semester.
  useEffect(() => {
    if (semesterId) return;
    if (semesters.isError) {
      setSemesterId('ALL');
      return;
    }
    if (!semesters.data) return;
    const withData = semesters.data.find((s) => s.attendanceRows > 0) ?? semesters.data.find((s) => s.current);
    setSemesterId(withData?.id ?? 'ALL');
  }, [semesters.data, semesters.isError, semesterId]);

  const allTerms = semesterId === 'ALL';
  const activeSemester = semesters.data?.find((s) => s.id === semesterId);
  // Wait for the default semester so the list is not fetched twice.
  const query = useOutreachStudents(
    { semesterId: allTerms ? undefined : semesterId || undefined, riskLevel: level || undefined },
    semesterId !== '',
  );
  const students = useMemo(() => query.data?.data ?? [], [query.data?.data]);

  const counts = useMemo(
    () => ({
      total: students.length,
      notContacted: students.filter((s) => !isRecentlyContacted(s)).length,
      absence: students.filter((s) => s.reasons.includes('HIGH_ABSENCE')).length,
      grades: students.filter((s) => s.reasons.includes('LOW_GPA') || s.reasons.includes('FAILED_COURSES')).length,
      high: students.filter((s) => s.riskLevel === 'HIGH').length,
    }),
    [students],
  );

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return students.filter((s) => {
      if (reason === 'NOT_CONTACTED' && isRecentlyContacted(s)) return false;
      if (reason !== 'ALL' && reason !== 'NOT_CONTACTED' && !s.reasons.includes(reason)) return false;
      if (!term) return true;
      return `${s.fullName ?? ''} ${s.studentCode} ${s.majorCode ?? ''}`.toLowerCase().includes(term);
    });
  }, [students, reason, search]);

  const selected = visible.find((s) => s.id === selectedId) ?? visible[0] ?? null;

  const handleAction = async (next: OutreachAction) => {
    if (!selected) return;
    if (next !== 'profile') {
      setAction(next);
      return;
    }
    try {
      setProfile(await advisorService.getStudentDetail(selected.id));
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  return (
    <div className="flex w-full flex-col gap-4 pb-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className={studentEyebrowClass}>Advising · Early warning</p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-ink-primary">Students to Advise</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Advisees flagged from imported attendance and grades. Review why, then reach out online, offline or by email.
          </p>
        </div>
        <label className="flex flex-col gap-1 sm:w-60">
          <span className="text-xs font-medium text-ink-secondary">Semester</span>
          <select
            value={semesterId}
            onChange={(e) => {
              setSemesterId(e.target.value);
              setSelectedId(null);
            }}
            className={studentSelectClass()}
            aria-label="Semester"
          >
            {!semesterId && <option value="">Loading…</option>}
            <option value="ALL">All semesters</option>
            {(semesters.data ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.code}
                {s.current ? ' (current)' : ''}
                {s.attendanceRows > 0 ? ` · ${s.attendanceRows} attendance rows` : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStatTile
          icon={<UsersThree />}
          label="Flagged"
          value={counts.total}
          meta={`${counts.high} high risk`}
          tone="neutral"
          isLoading={query.isLoading}
          active={reason === 'ALL'}
          onClick={() => setReason('ALL')}
        />
        <AdminStatTile
          icon={<UserCircleMinus />}
          label="Not contacted (30 days)"
          value={counts.notContacted}
          tone="brand"
          isLoading={query.isLoading}
          active={reason === 'NOT_CONTACTED'}
          onClick={() => setReason('NOT_CONTACTED')}
        />
        <AdminStatTile
          icon={<Warning />}
          label="High absence"
          value={counts.absence}
          tone="warning"
          isLoading={query.isLoading}
          active={reason === 'HIGH_ABSENCE'}
          onClick={() => setReason('HIGH_ABSENCE')}
        />
        <AdminStatTile
          icon={<WarningOctagon />}
          label="Low grades / failed"
          value={counts.grades}
          tone="danger"
          isLoading={query.isLoading}
          active={reason === 'LOW_GPA' || reason === 'FAILED_COURSES'}
          onClick={() => setReason('FAILED_COURSES')}
        />
      </div>

      <div className="grid min-h-[32rem] gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
          <div className="flex flex-col gap-3 border-b border-line p-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Reason">
              {REASON_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={reason === tab.value}
                  onClick={() => setReason(tab.value)}
                  className={cn(
                    'h-8 rounded-md px-2.5 text-xs font-semibold transition-colors',
                    reason === tab.value ? 'bg-brand-soft text-brand-ink' : 'text-ink-muted hover:bg-surface-hover',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <select value={level} onChange={(e) => setLevel(e.target.value)} className={cn(studentSelectClass(), 'w-32')} aria-label="Risk level">
                <option value="">Any risk</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
              </select>
              <label className={cn(studentInputClass(), 'flex w-full items-center gap-2 md:w-56')}>
                <MagnifyingGlass className="size-4 shrink-0 text-ink-subtle" aria-hidden />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Name or student ID"
                  aria-label="Search students"
                  className="w-full bg-transparent text-sm outline-none placeholder:text-ink-subtle"
                />
              </label>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {query.isLoading || !semesterId ? (
              <div className="space-y-2 p-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-14 animate-pulse rounded-md bg-surface-page" />
                ))}
              </div>
            ) : query.isError ? (
              <div className="p-4">
                <InlineAlert tone="error">
                  Could not load flagged students.{' '}
                  <button type="button" className="font-semibold underline" onClick={() => void query.refetch()}>
                    Retry
                  </button>
                </InlineAlert>
              </div>
            ) : visible.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
                <CheckCircle className="size-6 text-emerald-600" aria-hidden />
                <p className="text-sm font-semibold text-ink-primary">No students match</p>
                <p className="max-w-sm text-[13px] text-ink-muted">
                  {students.length === 0
                    ? `None of your advisees is flagged${activeSemester ? ` in ${activeSemester.code}` : ''}. Attendance is imported by the moderator each semester.`
                    : 'Try another filter.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line-soft" aria-label="Flagged students">
                {visible.map((student) => (
                  <StudentRow
                    key={student.id}
                    student={student}
                    active={selected?.id === student.id}
                    onSelect={() => setSelectedId(student.id)}
                  />
                ))}
              </ul>
            )}
          </div>
        </section>

        <aside className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs lg:sticky lg:top-4 lg:max-h-[calc(100vh-7rem)]">
          {selected ? (
            <OutreachDetailPanel
              key={selected.id}
              student={selected}
              semesterId={allTerms ? undefined : semesterId || undefined}
              semesterCode={allTerms ? undefined : activeSemester?.code}
              onAction={(next) => void handleAction(next)}
            />
          ) : (
            <p className="p-6 text-center text-[13px] text-ink-muted">Select a student to see attendance, grades and advising history.</p>
          )}
        </aside>
      </div>

      {selected && action === 'schedule' && <ScheduleOutreachModal student={selected} onClose={() => setAction(null)} />}
      {selected && action === 'email' && <EmailOutreachModal student={selected} onClose={() => setAction(null)} />}
      {selected && action === 'acknowledge' && <AcknowledgeModal student={selected} onClose={() => setAction(null)} />}
      {profile && <Student360Modal detail={profile} onClose={() => setProfile(null)} />}
    </div>
  );
}

function StudentRow({ student, active, onSelect }: { student: AtRiskStudent; active: boolean; onSelect: () => void }) {
  const level = RISK_LEVEL[student.riskLevel];
  const contacted = isRecentlyContacted(student);
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={active || undefined}
        className={cn(
          'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors',
          active ? 'bg-brand-soft/60' : 'hover:bg-surface-hover',
        )}
      >
        <span className={cn('h-9 w-1 shrink-0 rounded-full', student.riskLevel === 'HIGH' ? 'bg-red-600' : 'bg-amber-500')} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-ink-primary">{student.fullName ?? student.studentCode}</span>
            <span className="shrink-0 text-xs text-ink-subtle">{student.studentCode}</span>
          </span>
          <span className="mt-0.5 block truncate text-xs text-ink-muted">{student.reasonDetails ?? '—'}</span>
        </span>
        <span className="hidden shrink-0 flex-wrap justify-end gap-1 sm:flex">
          {student.reasons.map((r) => (
            <StatusPill key={r} tone="neutral">
              {RISK_REASON[r]?.short ?? r}
            </StatusPill>
          ))}
        </span>
        <span className="flex w-36 shrink-0 flex-col items-end gap-1">
          <StatusPill tone={level.tone}>{level.label}</StatusPill>
          <span className={cn('text-[11px] font-medium', contacted ? 'text-emerald-700' : 'text-ink-subtle')}>
            {relativeDays(student.lastContactAt)}
          </span>
        </span>
      </button>
    </li>
  );
}
