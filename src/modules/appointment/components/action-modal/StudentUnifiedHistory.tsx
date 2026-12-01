// Unified chronological history table combining a student's appointments and advising requests.

import { useMemo, useState } from 'react';
import { TableBody, TableHead, TableShell } from '@/shared/components/common/table/TablePrimitives';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { FilterDropdown, type FilterOption } from '@/modules/learning/components/curriculum/FilterDropdown';
import { Pagination } from '@/modules/management/components/Pagination';
import { AdvisorSearchField } from '../../../advising/components/workspace/AdvisorFilters';
import type { AdvisingRequest } from '../../../advising/types/advising';
import type { AdvisorAppointment } from '../../types/appointment';
import { HistoryEntryDetail, type UnifiedHistoryEntry } from './HistoryEntryDetail';
import { HistoryTableRow } from './HistoryTableRow';

const PAGE_SIZE = 7;

type KindFilter = 'ALL' | 'appointment' | 'request';

interface Props {
  appointments: AdvisorAppointment[];
  requests: AdvisingRequest[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function StudentUnifiedHistory({ appointments, requests, isLoading, isError, onRetry }: Props) {
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState<KindFilter>('ALL');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<UnifiedHistoryEntry | null>(null);

  const allEntries = useMemo<UnifiedHistoryEntry[]>(() => {
    const list: UnifiedHistoryEntry[] = [
      ...appointments.map((data) => ({
        kind: 'appointment' as const,
        id: `appt-${data.id}`,
        sortKey: data.startTime,
        data,
      })),
      ...requests.map((data) => ({
        kind: 'request' as const,
        id: `req-${data.id}`,
        sortKey: data.createdAt,
        data,
      })),
    ];
    return list.sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [appointments, requests]);

  const kindOptions = useMemo<FilterOption<KindFilter>[]>(
    () => [
      { key: 'ALL', label: 'All records', count: allEntries.length },
      { key: 'appointment', label: 'Appointments', count: appointments.length },
      { key: 'request', label: 'Requests', count: requests.length },
    ],
    [allEntries.length, appointments.length, requests.length],
  );

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (kind !== 'ALL' && entry.kind !== kind) return false;
      if (!keyword) return true;
      if (entry.kind === 'appointment') {
        const a = entry.data;
        return (
          (a.reason ?? '').toLowerCase().includes(keyword) ||
          (a.decisionNote ?? '').toLowerCase().includes(keyword) ||
          (a.consultationSummary ?? '').toLowerCase().includes(keyword)
        );
      }
      const r = entry.data;
      return (
        (r.title ?? '').toLowerCase().includes(keyword) ||
        (r.description ?? '').toLowerCase().includes(keyword)
      );
    });
  }, [allEntries, kind, search]);

  const paged = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  if (isError) {
    return (
      <InlineAlert tone="error" role="alert">
        Could not load student history.{' '}
        <button type="button" onClick={onRetry} className="font-semibold underline">
          Retry
        </button>
      </InlineAlert>
    );
  }

  if (selected) {
    return <HistoryEntryDetail entry={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line-soft bg-surface-page/50 px-4 py-2">
        <AdvisorSearchField
          value={search}
          onChange={(next) => {
            setSearch(next);
            setPage(0);
          }}
          placeholder="Search reason, title or note..."
          ariaLabel="Search student history"
          className="min-w-[180px] flex-1"
        />
        <FilterDropdown
          label="Filter type"
          value={kind}
          onChange={(next) => {
            setKind(next);
            setPage(0);
          }}
          options={kindOptions}
        />
      </div>

      <TableShell stickyHeader className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white">
        <thead>
          <tr>
            <TableHead>Type</TableHead>
            <TableHead>Date / Time</TableHead>
            <TableHead>Details</TableHead>
            <TableHead align="center">Channel</TableHead>
            <TableHead align="center">Status</TableHead>
          </tr>
        </thead>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={`sk-${i}`}>
                <td colSpan={5} className="px-4 py-3">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-line-soft" />
                </td>
              </tr>
            ))
          ) : paged.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-10 text-center text-xs text-ink-muted">
                {search || kind !== 'ALL' ? 'No matching history records.' : 'No advising history yet.'}
              </td>
            </tr>
          ) : (
            paged.map((entry) => <HistoryTableRow key={entry.id} entry={entry} onSelect={setSelected} />)
          )}
        </TableBody>
      </TableShell>

      <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} noun="records" onChange={setPage} />
    </div>
  );
}
