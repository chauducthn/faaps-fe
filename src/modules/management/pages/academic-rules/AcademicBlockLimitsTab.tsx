import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CaretDown, CheckCircle, Clock, FloppyDisk as Save, Plus, SlidersHorizontal, SpinnerGap, Stack, Trash as Trash2,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/shared/lib/apiError';
import { chunkArray } from '@/shared/lib/fetchAllPages';
import { cn } from '@/shared/lib/utils';
import { MENU_PANEL_CLASS } from '@/shared/components/ui/MenuParts';
import { AdminStatTile } from '../../components/AdminStatTile';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import {
  ACADEMIC_BLOCK_QUERY_KEY,
  academicBlockService,
  type AcademicBlockInput,
  type AcademicBlockItem,
} from '../../services/academic-block.service';
import { AcademicBlockModal } from './AcademicBlockModal';
import { AcademicBlocksTable } from './AcademicBlocksTable';

const NUM_INPUT_CLASS =
  'mt-1 h-9 w-full rounded-md border border-line bg-white px-3 text-[13px] font-semibold tabular-nums ' +
  'text-ink-primary shadow-2xs transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';
const PRIMARY_BTN_CLASS =
  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-brand px-3.5 text-[13px] font-semibold ' +
  'text-white shadow-2xs transition-colors hover:bg-brand-hover focus-visible:outline-none ' +
  'focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-45';
const SECONDARY_BTN_CLASS =
  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-line bg-white px-3.5 text-[13px] ' +
  'font-medium text-ink-secondary shadow-2xs transition-colors hover:bg-surface-hover ' +
  'disabled:cursor-not-allowed disabled:opacity-45';

export function AcademicBlockLimitsTab({ headerLeft }: { headerLeft?: ReactNode } = {}) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ACADEMIC_BLOCK_QUERY_KEY,
    queryFn: academicBlockService.getAdminConfig,
  });

  const [maxCr, setMaxCr] = useState('21');
  const [maxCo, setMaxCo] = useState('7');
  const [prepParts, setPrepParts] = useState('2');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicBlockItem | null>(null);
  const [deleting, setDeleting] = useState<AcademicBlockItem | null>(null);
  const [bulkDeleteTargets, setBulkDeleteTargets] = useState<AcademicBlockItem[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [limitsOpen, setLimitsOpen] = useState(false);
  const limitsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!limitsOpen) return;
    const onDown = (e: MouseEvent) => { if (!limitsRef.current?.contains(e.target as Node)) setLimitsOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setLimitsOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [limitsOpen]);

  useEffect(() => {
    if (!data?.limits) return;
    setMaxCr(String(data.limits.maxCreditsPerSemester));
    setMaxCo(String(data.limits.maxCoursesPerSemester));
    setPrepParts(String(data.limits.prepPartsPerSemester));
  }, [data?.limits]);

  const limitsDirty = !!data?.limits && (
    Number(maxCr) !== data.limits.maxCreditsPerSemester ||
    Number(maxCo) !== data.limits.maxCoursesPerSemester ||
    Number(prepParts) !== data.limits.prepPartsPerSemester
  );

  const saveLimits = useMutation({
    mutationFn: () => academicBlockService.updateLimits({
      maxCreditsPerSemester: Number(maxCr) || 21,
      maxCoursesPerSemester: Number(maxCo) || 7,
      prepPartsPerSemester: Number(prepParts) || 2,
    }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ACADEMIC_BLOCK_QUERY_KEY });
      toast.success('Semester study limits updated.');
      setLimitsOpen(false);
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  });

  const saveBlock = useMutation({
    mutationFn: (input: AcademicBlockInput) =>
      editing ? academicBlockService.updateBlock(editing.id, input) : academicBlockService.createBlock(input),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ACADEMIC_BLOCK_QUERY_KEY });
      toast.success(editing ? 'Study block updated.' : 'Study block created.');
      setModalOpen(false);
      setEditing(null);
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  });

  const removeBlock = useMutation({
    mutationFn: (id: string) => academicBlockService.deleteBlock(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ACADEMIC_BLOCK_QUERY_KEY });
      toast.success('Study block deleted.');
      setDeleting(null);
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  });

  const handleConfirmBulkDelete = async () => {
    if (bulkDeleteTargets.length === 0) return;
    setBulkBusy(true);
    let ok = 0; let failed = 0;
    try {
      for (const batch of chunkArray(bulkDeleteTargets, 10)) {
        for (const item of await Promise.allSettled(batch.map((b) => academicBlockService.deleteBlock(b.id)))) {
          if (item.status === 'fulfilled') ok += 1;
          else failed += 1;
        }
      }
      await qc.invalidateQueries({ queryKey: ACADEMIC_BLOCK_QUERY_KEY });
      if (ok > 0) toast.success(`Deleted ${ok} study block${ok === 1 ? '' : 's'}.`);
      if (failed > 0) toast.error(`Could not delete ${failed} study block${failed === 1 ? '' : 's'}.`);
      setBulkDeleteTargets([]);
    } finally { setBulkBusy(false); }
  };

  const blocks = data?.blocks ?? [];
  const activeBlocks = blocks.filter((b) => b.active).length;
  const limits = data?.limits;
  const bulkCount = bulkDeleteTargets.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>{headerLeft}</div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          <div ref={limitsRef} className="relative">
            <button
              type="button" onClick={() => setLimitsOpen((v) => !v)} aria-haspopup="dialog" aria-expanded={limitsOpen}
              className={cn(SECONDARY_BTN_CLASS, limitsOpen && 'bg-surface-hover text-ink-primary')}
            >
              <SlidersHorizontal className="size-4 text-ink-muted" aria-hidden />
              Semester limits
              <CaretDown className={cn('size-3 text-ink-subtle transition-transform', limitsOpen && 'rotate-180')} aria-hidden />
            </button>
            {limitsOpen && (
              <div role="dialog" aria-label="Global semester limits" className={cn(MENU_PANEL_CLASS, 'w-72 p-3')}>
                <p className="text-[13px] font-semibold text-ink-primary">Global semester limits</p>
                <p className="mt-0.5 text-[11px] text-ink-muted">Applies across Student Curriculum views and the AI Study Roadmap.</p>
                <div className="mt-3 space-y-2.5">
                  {([
                    ['limit-max-cr', 'Max credits / semester', maxCr, setMaxCr, 6, 36],
                    ['limit-max-co', 'Max courses / semester', maxCo, setMaxCo, 1, 15],
                    ['limit-prep', 'English prep parts / semester', prepParts, setPrepParts, 1, 4],
                  ] as const).map(([id, label, value, set, min, max]) => (
                    <div key={id} className="flex items-center justify-between gap-3">
                      <label htmlFor={id} className="text-xs font-medium text-ink-secondary">{label}</label>
                      <input
                        id={id} type="number" min={min} max={max} value={value}
                        onChange={(e) => set(e.target.value)} className={cn(NUM_INPUT_CLASS, 'mt-0 w-20 text-right')}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex justify-end border-t border-line-soft pt-3">
                  <button type="button" disabled={!limitsDirty || saveLimits.isPending} onClick={() => saveLimits.mutate()} className={PRIMARY_BTN_CLASS}>
                    {saveLimits.isPending ? <SpinnerGap className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
                    Save limits
                  </button>
                </div>
              </div>
            )}
          </div>
          <button type="button" onClick={() => { setEditing(null); setModalOpen(true); }} className={PRIMARY_BTN_CLASS}>
            <Plus className="size-4" aria-hidden /> Add block
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <AdminStatTile icon={<Stack />} label="Study blocks" value={isLoading ? '—' : String(blocks.length)} meta="configured" tone="neutral" />
        <AdminStatTile icon={<CheckCircle />} label="Active blocks" value={isLoading ? '—' : String(activeBlocks)} meta={`${blocks.length - activeBlocks} inactive`} tone="success" />
        <AdminStatTile icon={<SlidersHorizontal />} label="Max credits / semester" value={limits ? String(limits.maxCreditsPerSemester) : '—'} meta="global limit" tone="neutral" onClick={() => setLimitsOpen(true)} />
        <AdminStatTile icon={<Clock />} label="Max courses / semester" value={limits ? String(limits.maxCoursesPerSemester) : '—'} meta={limits ? `${limits.prepPartsPerSemester} English prep parts` : 'global limit'} tone="neutral" onClick={() => setLimitsOpen(true)} />
      </div>

      <section className="overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
        <div className="admin-fill">
          <AcademicBlocksTable
            blocks={blocks} isLoading={isLoading} isDeleting={removeBlock.isPending || bulkBusy}
            onEdit={(block) => { setEditing(block); setModalOpen(true); }}
            onDelete={(block) => setDeleting(block)}
            bulkActions={(selectedRows) => (
              <button
                type="button" disabled={bulkBusy} onClick={() => setBulkDeleteTargets(selectedRows)}
                className="inline-flex items-center gap-1.5 rounded-md bg-red-50 px-3 py-1.5 text-[13px] font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50"
              >
                <Trash2 className="size-3.5" /> Delete selected
              </button>
            )}
          />
        </div>
      </section>

      <AcademicBlockModal open={modalOpen} editing={editing} saving={saveBlock.isPending} onClose={() => { setModalOpen(false); setEditing(null); }} onSubmit={(input) => saveBlock.mutate(input)} />

      <ConfirmDialog
        open={!!deleting} title="Delete study block?"
        message={deleting ? `Delete "${deleting.name}" (${deleting.code})? This cannot be undone.` : ''}
        confirmLabel="Delete" destructive isLoading={removeBlock.isPending}
        onCancel={() => setDeleting(null)} onConfirm={() => { if (deleting) removeBlock.mutate(deleting.id); }}
      />

      <ConfirmDialog
        open={bulkCount > 0} title={`Delete ${bulkCount} study block${bulkCount === 1 ? '' : 's'}?`}
        message={`Delete ${bulkCount} selected study block${bulkCount === 1 ? '' : 's'}? This cannot be undone.`}
        confirmLabel="Delete selected" destructive isLoading={bulkBusy}
        onCancel={() => setBulkDeleteTargets([])} onConfirm={handleConfirmBulkDelete}
      />
    </div>
  );
}
