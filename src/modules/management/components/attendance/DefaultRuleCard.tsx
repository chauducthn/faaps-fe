import { useState } from 'react';
import { PencilSimple, ShieldCheck } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/shared/lib/apiError';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { useAttendanceConfigMutations } from '../../hooks/queries/useAttendance';
import { validateRule } from '../../services/attendance.service';
import { maxAbsentSessions, type AttendanceRule } from '../../types/attendance';
import { AttendanceRuleFields, fromDraft, toDraft, type RuleDraft } from './AttendanceRuleFields';

/** Inline default attendance summary placed in the Config table header, edited via modal. */
export function DefaultRuleCard({ rule }: { rule: AttendanceRule | undefined }) {
  const { saveDefault } = useAttendanceConfigMutations();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<RuleDraft | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openModal = () => {
    if (!rule) return;
    setDraft(toDraft(rule));
    setError(null);
    setOpen(true);
  };

  const closeModal = () => {
    if (saveDefault.isPending) return;
    setOpen(false);
    setError(null);
  };

  const dirty = !!rule && !!draft && JSON.stringify(toDraft(rule)) !== JSON.stringify(draft);

  const save = async () => {
    if (!draft) return;
    const value = fromDraft(draft);
    const invalid = validateRule(value);
    if (invalid) return setError(invalid);
    setError(null);
    try {
      await saveDefault.mutateAsync(value);
      toast.success('Default attendance condition saved.');
      setOpen(false);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  const maxAbsent = rule ? maxAbsentSessions(rule) : null;

  return (
    <>
      <div role="region" aria-labelledby="default-rule" className="flex min-w-0 flex-wrap items-center gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand">
            <ShieldCheck className="size-4" aria-hidden />
          </span>
          <h2 id="default-rule" className="text-sm font-semibold tracking-tight text-ink-primary">
            Default condition
          </h2>
        </div>

        {rule ? (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="rounded-sm bg-surface-page px-2 py-0.5 tabular-nums text-ink-secondary">
              <strong className="font-semibold text-ink-primary">{rule.totalSessions}</strong> sessions
            </span>
            <span className="rounded-sm bg-surface-page px-2 py-0.5 tabular-nums text-ink-secondary">
              Min <strong className="font-semibold text-ink-primary">{rule.minAttendancePercent}%</strong>
            </span>
            <span className="rounded-sm bg-surface-page px-2 py-0.5 tabular-nums text-ink-secondary">
              Max <strong className="font-semibold text-ink-primary">{maxAbsent}</strong> absent
            </span>
            <span className="rounded-sm bg-amber-50 px-2 py-0.5 font-medium tabular-nums text-amber-700">
              Warn at {rule.warnAbsentSessions}
            </span>
            <button
              type="button"
              onClick={openModal}
              aria-label="Edit default condition"
              className={
                'inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-line bg-white px-2.5 ' +
                'text-xs font-semibold text-ink-primary transition-colors hover:bg-surface-hover'
              }
            >
              <PencilSimple className="size-3.5 text-ink-muted" aria-hidden />
              Edit
            </button>
          </div>
        ) : (
          <div className="h-6 w-64 animate-pulse rounded-sm bg-line-soft" />
        )}
      </div>

      <Modal open={open} onClose={closeModal} title="Default condition">
        <ModalHeader
          icon={<ShieldCheck aria-hidden />}
          tone="brand"
          title="Default condition"
          description="Used by every course that has no custom attendance override."
          onClose={closeModal}
          closeDisabled={saveDefault.isPending}
        />
        <ModalBody className="flex flex-col gap-3">
          {draft && (
            <AttendanceRuleFields
              draft={draft}
              onChange={setDraft}
              idPrefix="default-rule"
              disabled={saveDefault.isPending}
            />
          )}
          {error && (
            <p
              role="alert"
              className="rounded-md border border-red-200/80 bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700"
            >
              {error}
            </p>
          )}
        </ModalBody>
        <ModalFooter>
          <button
            type="button"
            onClick={closeModal}
            disabled={saveDefault.isPending}
            className={modalButtonClass('secondary')}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saveDefault.isPending}
            className={modalButtonClass('primary')}
          >
            {saveDefault.isPending ? 'Saving…' : 'Save default'}
          </button>
        </ModalFooter>
      </Modal>
    </>
  );
}
