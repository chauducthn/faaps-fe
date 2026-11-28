// src/modules/advising/components/reports/ReportStates.tsx
// Ba trang thai chung cua mot khoi bieu do: loading (skeleton), error (retry),
// va empty (khong co du lieu). Dung chung de moi panel co mot hinh dang nhat quan.
//
// Ve "empty": khac voi "error", rong la ket qua dung — khong phai loi.

import { ChartBar as BarChart3, Warning as TriangleAlert } from '@phosphor-icons/react';

/** Skeleton giu dung chieu cao cua bieu do (300px) de layout khong nhay khi data ve. */
export function ChartSkeleton() {
  return (
    <div className="h-[300px] w-full animate-pulse rounded-lg bg-surface-page" aria-hidden />
  );
}

/** Loi tai: noi ro nguyen nhan va dua ngay nut thu lai. */
export function ChartError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex h-[300px] flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-lg bg-red-50 text-red-600">
        <TriangleAlert className="size-6" aria-hidden />
      </span>
      <p className="text-sm font-semibold text-ink-primary">Could not load this chart</p>
      <p className="max-w-xs text-xs leading-relaxed text-ink-muted">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-1 inline-flex h-9 cursor-pointer items-center rounded-md border border-line bg-white px-4 text-sm font-medium text-ink-secondary transition-colors hover:border-brand/40 hover:text-brand"
      >
        Retry
      </button>
    </div>
  );
}

/** Khong co du lieu de ve — huong dan buoc tiep theo chu khong chi "khong co du lieu". */
export function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[300px] flex-col items-center justify-center gap-2 px-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-lg bg-surface-page text-ink-subtle">
        <BarChart3 className="size-6" aria-hidden />
      </span>
      <p className="text-sm font-semibold text-ink-primary">No data to show</p>
      <p className="max-w-xs text-xs leading-relaxed text-ink-muted">{message}</p>
    </div>
  );
}
