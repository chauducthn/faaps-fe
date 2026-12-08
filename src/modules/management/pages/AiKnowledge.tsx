// Admin: what the AI advisor knows beyond student records.
// Official facts are the only source it may quote fees, deadlines and rules from; students' tips and claims
// wait here until staff approve them (they then become facts) or reject them.
import { useMemo, useState, type ReactNode } from 'react';
import {
  BookBookmark,
  ChatsCircle,
  CheckCircle,
  FileArrowUp,
  PencilSimple,
  Plus,
  Trash,
  UsersThree,
  Warning,
  XCircle,
} from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { AdminTabBar } from '../components/AdminTabBar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAiCandidates, useAiFacts, useAiKnowledgeMutations } from '../../ai/hooks/useAiKnowledge';
import {
  AI_FACT_CATEGORIES,
  type AiKnowledgeCandidate,
  type AiOfficialFact,
} from '../../ai/types/ai-knowledge';
import { AiFactFormModal, type AiFactFormValues } from './ai/AiFactFormModal';
import { AiFactImportModal } from './ai/AiFactImportModal';

type Tab = 'FACTS' | 'REVIEW';

const categoryLabel = (value: string) => AI_FACT_CATEGORIES.find((c) => c.value === value)?.label ?? value;
const dateOf = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '');

export default function AiKnowledge({ headerLeft }: { headerLeft?: ReactNode } = {}) {
  const [tab, setTab] = useState<Tab>('FACTS');
  const facts = useAiFacts();
  const candidates = useAiCandidates('PENDING');
  const { saveFact, deleteFact, review, bulkDeleteFacts, bulkRejectCandidates, extractDocument, batchSaveFacts } =
    useAiKnowledgeMutations();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [importing, setImporting] = useState(false);

  const [editing, setEditing] = useState<AiOfficialFact | 'new' | null>(null);
  const [approving, setApproving] = useState<AiKnowledgeCandidate | null>(null);
  const [deleting, setDeleting] = useState<AiOfficialFact | null>(null);

  const factList = facts.data ?? [];
  const candidateList = candidates.data ?? [];
  const expiredCount = factList.filter((f) => f.expired && f.isActive).length;
  const visibleIds = (tab === 'FACTS' ? factList : candidateList).map((x) => x.id);
  const pickedIds = visibleIds.filter((id) => picked.has(id));
  const togglePick = (id: string, on: boolean) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const busy = bulkDeleteFacts.isPending || bulkRejectCandidates.isPending;

  const editInitial = useMemo<Partial<AiFactFormValues> | undefined>(() => {
    if (!editing || editing === 'new') return undefined;
    return { ...editing, courseCode: editing.courseCode ?? '', sourceUrl: editing.sourceUrl ?? '',
      effectiveFrom: editing.effectiveFrom ?? '', validUntil: editing.validUntil ?? '' };
  }, [editing]);

  const approveInitial = useMemo<Partial<AiFactFormValues> | undefined>(() => {
    if (!approving) return undefined;
    return {
      category: approving.kind === 'COURSE_TIP' ? 'COURSE_TIP' : 'OTHER',
      title: `${approving.courseCode ? `${approving.courseCode} - ` : ''}${approving.kind === 'COURSE_TIP' ? 'Student tip' : 'Student report'}`,
      content: approving.claim,
      courseCode: approving.courseCode ?? '',
    };
  }, [approving]);

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {headerLeft}
        <div className="flex flex-wrap items-center gap-2">
        <AdminTabBar
          ariaLabel="AI knowledge tabs"
          activeKey={tab}
          onChange={(next) => {
            setTab(next as Tab);
            setPicked(new Set());
          }}
          tabs={[
            { key: 'FACTS', label: 'Official facts', icon: BookBookmark, count: factList.length, badgeTone: 'slate' },
            { key: 'REVIEW', label: 'Shared by students', icon: ChatsCircle, count: candidateList.length, badgeTone: 'orange' },
          ]}
        />
        {tab === 'FACTS' && (
          <>
            <button
              type="button"
              onClick={() => setImporting(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-hover"
            >
              <FileArrowUp className="size-4 text-brand" weight="bold" /> Import PDF / Image
            </button>
            <button
              type="button"
              onClick={() => setEditing('new')}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
            >
              <Plus className="size-4" weight="bold" /> Add fact
            </button>
          </>
        )}
        </div>
      </div>

      <p className="text-xs text-ink-muted">
        {tab === 'FACTS'
          ? 'The AI advisor quotes tuition, deadlines, schedules and rules only from active facts that have not expired. Without a fact it tells students that FAAPS has no confirmed figure.'
          : 'Tips and claims students shared in chat. They never reach other students until you approve them. The count shows how many different students said something on the same topic: a signal to check, not proof.'}
      </p>

      {tab === 'FACTS' && expiredCount > 0 && (
        <p className="flex items-center gap-1.5 rounded-md bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
          <Warning className="size-4" /> {expiredCount} active fact{expiredCount > 1 ? 's have' : ' has'} expired: the AI
          will not quote {expiredCount > 1 ? 'them' : 'it'} until you update the dates.
        </p>
      )}

      {visibleIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-white px-3 py-2">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary">
            <input
              type="checkbox"
              checked={pickedIds.length === visibleIds.length}
              ref={(el) => {
                if (el) el.indeterminate = pickedIds.length > 0 && pickedIds.length < visibleIds.length;
              }}
              onChange={(e) => setPicked(e.target.checked ? new Set(visibleIds) : new Set())}
              className="size-4 accent-brand"
            />
            {pickedIds.length > 0 ? `${pickedIds.length} selected` : 'Select all'}
          </label>
          {pickedIds.length > 0 && (
            <div className="ml-auto flex items-center gap-2">
              {tab === 'REVIEW' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => bulkRejectCandidates.mutate(pickedIds, { onSuccess: () => setPicked(new Set()) })}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-line px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50"
                >
                  <XCircle className="size-3.5" /> Reject selected
                </button>
              )}
              {tab === 'FACTS' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setBulkDeleting(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-50"
                >
                  <Trash className="size-3.5" /> Delete selected
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <section className="overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
        {tab === 'FACTS' ? (
          facts.isLoading ? (
            <p className="px-4 py-10 text-center text-sm text-ink-muted">Loading facts…</p>
          ) : factList.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-ink-muted">
              No facts yet. Add the current tuition, payment deadlines and key rules so the AI can quote them.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {factList.map((f) => (
                <li key={f.id} className="flex items-start gap-3 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={picked.has(f.id)}
                    onChange={(e) => togglePick(f.id, e.target.checked)}
                    aria-label={`Select ${f.title}`}
                    className="mt-1 size-4 shrink-0 accent-brand"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-sm bg-brand-soft px-1.5 py-0.5 text-[11px] font-medium text-brand-ink">
                        {categoryLabel(f.category)}
                      </span>
                      {f.courseCode && (
                        <span className="rounded-sm bg-surface-page px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                          {f.courseCode}
                        </span>
                      )}
                      <span className="text-sm font-semibold text-ink-primary">{f.title}</span>
                      {!f.isActive && <span className="text-[11px] text-ink-subtle">Inactive</span>}
                      {f.expired && <span className="text-[11px] font-medium text-amber-700">Expired</span>}
                    </div>
                    <p className="mt-1 whitespace-pre-line text-[13px] text-ink-secondary">{f.content}</p>
                    <p className="mt-1 text-[11px] text-ink-subtle">
                      {[
                        f.effectiveFrom && `From ${dateOf(f.effectiveFrom)}`,
                        f.validUntil && `until ${dateOf(f.validUntil)}`,
                        `updated ${dateOf(f.updatedAt)}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                      {f.sourceUrl && (
                        <>
                          {' · '}
                          <a href={f.sourceUrl} target="_blank" rel="noreferrer noopener" className="text-brand-ink hover:underline">
                            source
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing(f)}
                      aria-label={`Edit ${f.title}`}
                      className="rounded-md p-1.5 text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink-primary"
                    >
                      <PencilSimple className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(f)}
                      aria-label={`Delete ${f.title}`}
                      className="rounded-md p-1.5 text-ink-subtle transition-colors hover:bg-surface-hover hover:text-red-600"
                    >
                      <Trash className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )
        ) : candidates.isLoading ? (
          <p className="px-4 py-10 text-center text-sm text-ink-muted">Loading…</p>
        ) : candidateList.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-ink-muted">Nothing waiting for review.</p>
        ) : (
          <ul className="divide-y divide-line">
            {candidateList.map((c) => (
              <li key={c.id} className="flex flex-wrap items-start gap-3 px-4 py-3 sm:flex-nowrap">
                <input
                  type="checkbox"
                  checked={picked.has(c.id)}
                  onChange={(e) => togglePick(c.id, e.target.checked)}
                  aria-label={`Select ${c.claim.slice(0, 40)}`}
                  className="mt-1 size-4 shrink-0 accent-brand"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        'rounded-sm px-1.5 py-0.5 text-[11px] font-medium',
                        c.kind === 'COURSE_TIP' ? 'bg-brand-soft text-brand-ink' : 'bg-amber-50 text-amber-800',
                      )}
                    >
                      {c.kind === 'COURSE_TIP' ? 'Course tip' : 'Claimed fact'}
                    </span>
                    {c.courseCode && (
                      <span className="rounded-sm bg-surface-page px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                        {c.courseCode}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[11px] text-ink-subtle">
                      <UsersThree className="size-3.5" /> {c.studentCount} student{c.studentCount > 1 ? 's' : ''} on this topic
                    </span>
                    <span className="text-[11px] text-ink-subtle">· {dateOf(c.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-[13px] text-ink-primary">“{c.claim}”</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={review.isPending}
                    onClick={() => review.mutate({ id: c.id, body: { action: 'REJECT' } })}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-line px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50"
                  >
                    <XCircle className="size-3.5" /> Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => setApproving(c)}
                    className="inline-flex h-8 items-center gap-1 rounded-md bg-brand px-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
                  >
                    <CheckCircle className="size-3.5" /> Verify &amp; approve
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AiFactFormModal
        open={editing !== null}
        title={editing === 'new' ? 'Add official fact' : 'Edit official fact'}
        initial={editInitial}
        submitLabel="Save fact"
        busy={saveFact.isPending}
        onClose={() => setEditing(null)}
        onSubmit={(body) =>
          saveFact.mutate(
            { id: editing && editing !== 'new' ? editing.id : undefined, body },
            { onSuccess: () => setEditing(null) },
          )
        }
      />

      <AiFactFormModal
        open={approving !== null}
        title="Approve as official fact"
        initial={approveInitial}
        submitLabel="Approve"
        busy={review.isPending}
        onClose={() => setApproving(null)}
        onSubmit={(body) =>
          approving &&
          review.mutate(
            {
              id: approving.id,
              body: {
                action: 'APPROVE',
                category: body.category,
                title: body.title,
                content: body.content,
                sourceUrl: body.sourceUrl,
                validUntil: body.validUntil,
              },
            },
            { onSuccess: () => setApproving(null) },
          )
        }
      />

      <ConfirmDialog
        open={bulkDeleting}
        title="Delete selected facts?"
        message={`The AI advisor will stop quoting ${pickedIds.length} fact${pickedIds.length === 1 ? '' : 's'} immediately. This cannot be undone.`}
        confirmLabel={`Delete ${pickedIds.length}`}
        destructive
        isLoading={bulkDeleteFacts.isPending}
        targetLabel={`${pickedIds.length} fact${pickedIds.length === 1 ? '' : 's'}`}
        onCancel={() => setBulkDeleting(false)}
        onConfirm={() =>
          bulkDeleteFacts.mutate(pickedIds, {
            onSuccess: () => {
              setBulkDeleting(false);
              setPicked(new Set());
            },
          })
        }
      />

      <AiFactImportModal
        open={importing}
        extracting={extractDocument.isPending}
        saving={batchSaveFacts.isPending}
        onClose={() => setImporting(false)}
        onExtract={(file, opts) => extractDocument.mutateAsync({ file, opts })}
        onApprove={(items) => batchSaveFacts.mutateAsync(items)}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this fact?"
        message="The AI advisor will stop quoting it immediately. This cannot be undone."
        confirmLabel="Delete"
        destructive
        targetLabel={deleting?.title}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteFact.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </div>
  );
}
