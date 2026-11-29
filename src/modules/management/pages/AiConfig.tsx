import { useMemo, useState, type ReactNode } from 'react';
import type { PaginationState } from '@tanstack/react-table';
import AiConfigForm from '../components/ai-config/AiConfigForm';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DataTable } from '../../../shared/components/common/DataTable';
import { useAiConfigsQuery } from '../../ai/hooks/queries/useAiConfigQuery';
import { useAiConfigMutations } from '../../ai/hooks/mutations/useAiConfigMutations';
import type { AiConfig } from '../../ai/types/ai-config';
import type { CreateAiConfigFormValues } from '../../ai/validations/ai-config.schema';
import { createAiConfigColumns } from './ai/aiConfigColumns';
import { AiConfigFilterBar, AiConfigTopBar, AiSectionTabs, type AiSectionKey } from './ai/AiConfigHeader';
import AiKnowledge from './AiKnowledge';
import AiPerformancePage from './AiPerformance';
import { AiConfigEmptyState, AiConfigErrorState } from './ai/AiConfigPanels';

const PAGE_SIZE = 10;
type FormMode = 'create' | 'edit' | 'view';

/** AI Configuration with AI Knowledge and AI Performance as tabs of the same page; opens on AI Performance. */
export default function AiConfigPage({ initialSection = 'performance' }: { initialSection?: AiSectionKey } = {}) {
  const [section, setSection] = useState<AiSectionKey>(initialSection);
  const sectionTabs = <AiSectionTabs active={section} onChange={setSection} />;
  if (section === 'knowledge') return <AiKnowledge headerLeft={sectionTabs} />;
  if (section === 'performance') return <AiPerformancePage headerLeft={sectionTabs} />;
  return <AiConfigsSection headerLeft={sectionTabs} />;
}

function AiConfigsSection({ headerLeft }: { headerLeft: ReactNode }) {
  const [search, setSearch] = useState('');
  const [provider, setProvider] = useState('ALL');
  const [status, setStatus] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: PAGE_SIZE });

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<FormMode>('create');
  const [selected, setSelected] = useState<AiConfig | null>(null);
  const [deleting, setDeleting] = useState<AiConfig | null>(null);

  const params = useMemo(
    () => ({
      search: search || undefined,
      provider: provider === 'ALL' ? undefined : (provider as 'GEMINI' | 'OPENROUTER' | 'OTHER'),
      isActive: status === 'ALL' ? undefined : status === 'ACTIVE',
      page: pagination.pageIndex,
      size: pagination.pageSize,
    }),
    [search, provider, status, pagination.pageIndex, pagination.pageSize],
  );

  const listQuery = useAiConfigsQuery(params);
  const { create, isCreating, update, isUpdating, setSecret, testConnection, remove, isRemoving } = useAiConfigMutations();

  const items = useMemo(() => listQuery.data?.items ?? [], [listQuery.data]);
  const totalItems = listQuery.data?.totalItems ?? 0;

  const stats = useMemo(
    () => ({
      total: listQuery.data?.totalItems,
      active: items.filter((c) => c.isActive).length,
      missingKey: items.filter((c) => !c.hasApiKey).length,
    }),
    [items, listQuery.data?.totalItems],
  );

  const resetPage = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const hasFilters = search !== '' || provider !== 'ALL' || status !== 'ALL';
  const clearFilters = () => {
    setSearch('');
    setProvider('ALL');
    setStatus('ALL');
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const openForm = (mode: FormMode, cfg: AiConfig | null = null) => {
    setSelected(cfg);
    setFormMode(mode);
    setFormOpen(true);
  };
  const openCreate = () => openForm('create', null);

  const columns = useMemo(
    () => createAiConfigColumns({
      onOpen: (cfg) => openForm('edit', cfg),
      onEdit: (cfg) => openForm('edit', cfg),
      onTest: (cfg) => void testConnection(cfg.id).catch(() => undefined),
      onDelete: setDeleting,
    }),
    [testConnection],
  );

  return (
    <div className="w-full space-y-4">
      <AiConfigTopBar
        headerLeft={headerLeft}
        total={stats.total}
        active={stats.active}
        missingKey={stats.missingKey}
        shownCount={items.length}
        isFetching={listQuery.isFetching}
        status={status}
        onClearAll={() => resetPage(setStatus)('ALL')}
        onToggleActive={() => resetPage(setStatus)(status === 'ACTIVE' ? 'ALL' : 'ACTIVE')}
        onCreate={() => openCreate()}
      />

      <section className="overflow-hidden rounded-lg border border-line/80 bg-white shadow-2xs">
        <AiConfigFilterBar
          search={search}
          provider={provider}
          status={status}
          hasFilters={hasFilters}
          onSearchChange={resetPage(setSearch)}
          onProviderChange={resetPage(setProvider)}
          onStatusChange={resetPage(setStatus)}
          onClear={clearFilters}
        />

        <div className="admin-fill">
          {listQuery.isError ? (
            <AiConfigErrorState onRetry={() => listQuery.refetch()} />
          ) : !listQuery.isLoading && items.length === 0 ? (
            <AiConfigEmptyState hasFilters={hasFilters} onClear={clearFilters} onCreate={() => openCreate()} />
          ) : (
            <div className="relative h-full">
              {listQuery.isFetching && !listQuery.isLoading && (
                <div className="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-brand-soft-strong">
                  <div className="h-full w-1/3 animate-[slide_1s_ease-in-out_infinite] rounded-full bg-brand" />
                </div>
              )}
              <DataTable
                className="h-full" manual columns={columns} data={items} searchKey="name" showSearch={false}
                showPageSizeSelect={false} showPageJump
                getRowId={(row) => row.id} isLoading={listQuery.isLoading} totalRowCount={totalItems}
                pagination={pagination} onPaginationChange={setPagination}
                emptyText={hasFilters ? 'No configurations match your filters.' : 'No configurations yet.'}
              />
            </div>
          )}
        </div>
      </section>
      <style>{`@keyframes slide { 0% { transform: translateX(-100%);} 100% { transform: translateX(300%);} }`}</style>

      <AiConfigForm
        open={formOpen} mode={formMode} initial={selected} isLoading={isCreating || isUpdating}
        onClose={() => setFormOpen(false)}
        onSubmit={async (values: CreateAiConfigFormValues, apiKey?: string) => {
          try {
            const saved = formMode === 'edit' && selected
              ? await update({ id: selected.id, body: values })
              : await create(values);
            if (apiKey) await setSecret({ id: saved.id, body: { apiKey } });
            setFormOpen(false);
          } catch { return; }
        }}
      />

      <ConfirmDialog
        open={!!deleting} title="Delete AI configuration?" confirmLabel="Delete" destructive isLoading={isRemoving}
        message={deleting ? `Delete ${deleting.name}? AI features that rely on it will stop working.` : ''}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          try { await remove(deleting.id); } finally { setDeleting(null); }
        }}
      />
    </div>
  );
}
