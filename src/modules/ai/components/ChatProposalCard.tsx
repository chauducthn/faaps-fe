// A change the AI advisor prepared: a roadmap move, a Draft change or marks for a course. Nothing changes until
// the student presses the confirm button; a roadmap change is then saved as their custom roadmap (switchable on
// Study Journey), a Draft change updates Curriculum Courses, marks are saved in Course Learning Plan.
import type { Icon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import {
  ArrowRight,
  CheckCircle,
  ClipboardText,
  ListChecks,
  ListPlus,
  MapTrifold,
  SpinnerGap,
  Warning,
  XCircle,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { useDecideAiProposal } from '../hooks/mutations/useAiStudentMutations';
import type { AiPlanProposal, AiProposalKind } from '../types/ai-student';

const KIND_COPY: Record<AiProposalKind, { title: string; apply: string; link: string; linkLabel: string; icon: Icon }> = {
  ROADMAP: {
    title: 'Proposed roadmap change',
    apply: 'Apply to my roadmap',
    link: '/student/study-journey',
    linkLabel: 'Open Study Journey',
    icon: MapTrifold,
  },
  DRAFT: {
    title: 'Proposed Draft change',
    apply: 'Update my Draft',
    link: '/student/curriculum',
    linkLabel: 'Open Curriculum Courses',
    icon: ListPlus,
  },
  TASKS: {
    title: 'Proposed learning tasks',
    apply: 'Add to my plan',
    link: '/student/learning-plan',
    linkLabel: 'Open Course Learning Plan',
    icon: ListChecks,
  },
  GRADES: {
    title: 'Proposed grade update',
    apply: 'Save these marks',
    link: '/student/learning-plan',
    linkLabel: 'Open Course Learning Plan',
    icon: ClipboardText,
  },
};

const splitChange = (change: string) => {
  const [course, move] = change.split(/:\s(?=[^:]*->)/);
  const [from, to] = (move ?? '').split('->').map((s) => s.trim());
  return { course, from, to };
};

export function ChatProposalCard({ proposal, conversationId }: { proposal: AiPlanProposal; conversationId: string }) {
  const decide = useDecideAiProposal(conversationId);
  const pending = proposal.status === 'PENDING';
  const busy = decide.isPending;
  const copy = KIND_COPY[proposal.kind ?? 'ROADMAP'] ?? KIND_COPY.ROADMAP;
  const KindIcon = copy.icon;

  return (
    <div className="mt-3 overflow-hidden rounded-md border border-brand/30 bg-white">
      <div className="flex items-start gap-2.5 border-b border-line bg-brand-soft px-3 py-2.5">
        <KindIcon className="mt-0.5 size-4 shrink-0 text-brand-ink" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-ink-primary">{copy.title}</p>
          {proposal.summary && <p className="text-xs text-ink-secondary">{proposal.summary}</p>}
        </div>
        {!pending && (
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-medium',
              proposal.status === 'APPLIED' ? 'bg-emerald-50 text-emerald-700' : 'bg-surface-page text-ink-muted',
            )}
          >
            {proposal.status === 'APPLIED' ? <CheckCircle className="size-3" /> : <XCircle className="size-3" />}
            {proposal.status === 'APPLIED' ? 'Applied' : 'Dismissed'}
          </span>
        )}
      </div>

      <div className="space-y-2.5 px-3 py-2.5">
        <ul className="space-y-1">
          {proposal.changes.map((change) => {
            const { course, from, to } = splitChange(change);
            return (
              <li key={change} className="flex flex-wrap items-center gap-x-1.5 text-[12.5px] text-ink-primary">
                <span className="font-medium">{course}</span>
                {from && to && (
                  <span className="inline-flex items-center gap-1 text-ink-muted">
                    {from} <ArrowRight className="size-3" /> <span className="font-semibold text-brand-ink">{to}</span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>

        {proposal.warnings.length > 0 && (
          <div className="rounded-md bg-amber-50 px-2.5 py-2 text-[12px] text-amber-800">
            <p className="mb-1 flex items-center gap-1 font-semibold">
              <Warning className="size-3.5" /> Check before applying
            </p>
            <ul className="list-disc space-y-0.5 pl-4">
              {proposal.warnings.slice(0, 6).map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {proposal.terms.length > 0 && (
          <details className="text-[12px] text-ink-secondary">
            <summary className="cursor-pointer font-medium text-ink-secondary">
              Resulting plan
              {proposal.projectedGraduationTerm && ` · graduation ${proposal.projectedGraduationTerm}`}
            </summary>
            <div className="mt-1.5 space-y-1">
              {proposal.terms.map((t) => (
                <p key={t.semesterCode}>
                  <span className="font-semibold text-ink-primary">{t.semesterCode}</span>
                  <span className="text-ink-subtle"> · {t.totalCredits} cr · </span>
                  {t.courses.map((c) => c.split(' ')[0]).join(', ')}
                </p>
              ))}
            </div>
          </details>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-3 py-2">
        {pending ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => decide.mutate({ id: proposal.id, decision: 'dismiss' })}
              className="inline-flex h-8 items-center rounded-md border border-line px-3 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50"
            >
              Dismiss
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => decide.mutate({ id: proposal.id, decision: 'apply' })}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-brand px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-50"
            >
              {busy && <SpinnerGap className="size-3.5 animate-spin" />}
              {copy.apply}
            </button>
          </>
        ) : (
          <Link to={copy.link} className="text-xs font-medium text-brand-ink hover:underline">
            {copy.linkLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
