// src/modules/advising/components/reports/ReportKpiCard.tsx
// The KPI read-only cua trang Reports — dong bo voi AdminStatTile dung chung
// trong san pham (icon tile semantic, so lon tabular).
//
// Read-only: khong hover, khong click. Chi la so lieu de doc.

import type { Icon as PhosphorIcon } from '@phosphor-icons/react';
import { AdminStatTile, type AdminStatTone } from '../../../management/components/AdminStatTile';

export interface ReportKpi {
  label: string;
  value: string;
  sub: string;
  icon: PhosphorIcon;
  /** Nghia cua mau: neutral | brand | success | warning | danger. */
  tone: AdminStatTone;
}

interface Props {
  kpi: ReportKpi;
  /** Dang tai — so hien la dau gach ngang thay vi so that. */
  loading?: boolean;
}

export function ReportKpiCard({ kpi, loading }: Props) {
  return (
    <AdminStatTile
      icon={<kpi.icon aria-hidden />}
      label={kpi.label}
      value={kpi.value}
      meta={kpi.sub}
      tone={kpi.tone}
      isLoading={loading}
    />
  );
}

/** Skeleton cua hang KPI — giu dung bo khong de layout khong nhay. */
export function ReportKpiSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-lg border border-line bg-white px-3.5 py-3">
          <span className="size-9 shrink-0 animate-pulse rounded-md bg-line-soft" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 w-20 animate-pulse rounded bg-line-soft" />
            <div className="h-5 w-16 animate-pulse rounded-sm bg-line-soft" />
          </div>
        </div>
      ))}
    </div>
  );
}
