// Top-of-tab clickable stat strip summarizing the selected month's appointments.

import { CalendarBlank, CalendarCheck, CheckCircle, Eye } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { AdminStatTile, type AdminStatTone } from '../../../management/components/AdminStatTile';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';

export function AdvisorLeftTabBar({
  activeTab,
  selected,
  onChange,
}: {
  activeTab: 'calendar' | 'info';
  selected: AdvisorAppointment | null;
  onChange: (next: 'calendar' | 'info') => void;
}) {
  const tabClass = (active: boolean) =>
    cn(
      'inline-flex h-7 items-center justify-center gap-1 rounded-sm px-2 text-[11px] font-semibold transition-colors',
      'disabled:cursor-not-allowed disabled:opacity-45',
      active ? 'bg-brand text-white' : 'text-ink-secondary hover:bg-white hover:text-ink-primary',
    );
  return (
    <div
      role="tablist"
      aria-label="Advisor workspace view"
      className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-md border border-line bg-surface-page p-0.5"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'calendar'}
        onClick={() => onChange('calendar')}
        className={tabClass(activeTab === 'calendar')}
      >
        <CalendarBlank className="size-3.5" aria-hidden />
        Calendar
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'info'}
        disabled={!selected}
        title={selected ? `Advising info for ${selected.studentName}` : 'Click an upcoming request to view advising info'}
        onClick={() => {
          if (selected) onChange('info');
        }}
        className={tabClass(activeTab === 'info')}
      >
        <Eye className="size-3.5" aria-hidden />
        Advising Info
      </button>
    </div>
  );
}

interface AdvisorMonthOverviewProps {
  appointments: AdvisorAppointment[];
  activeStatus: string;
  isLoading: boolean;
  onStatusFilter: (next: string) => void;
}

export function AdvisorMonthOverview({
  appointments,
  activeStatus,
  isLoading,
  onStatusFilter,
}: AdvisorMonthOverviewProps) {
  const counts = {
    ACCEPTED: 0,
    COMPLETED: 0,
  };
  for (const item of appointments) {
    if (item.status in counts) {
      counts[item.status as keyof typeof counts] += 1;
    }
  }

  const tiles: {
    key: keyof typeof counts;
    label: string;
    meta: string;
    icon: typeof CalendarCheck;
    tone: AdminStatTone;
  }[] = [
    { key: 'ACCEPTED', label: 'Coming soon', meta: 'upcoming', icon: CalendarCheck, tone: 'brand' },
    { key: 'COMPLETED', label: 'Completed', meta: 'finished', icon: CheckCircle, tone: 'success' },
  ];

  return (
    <div className="grid shrink-0 grid-cols-2 gap-2.5">
      {tiles.map((tile) => {
        const Icon = tile.icon;
        const active = activeStatus === tile.key;
        return (
          <AdminStatTile
            key={tile.key}
            icon={<Icon aria-hidden />}
            label={tile.label}
            value={String(counts[tile.key])}
            meta={tile.meta}
            tone={tile.tone}
            active={active}
            isLoading={isLoading}
            onClick={() => onStatusFilter(active ? '' : tile.key)}
          />
        );
      })}
    </div>
  );
}
