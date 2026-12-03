import { useMemo, useState } from 'react';

/** Props consumed by DataTablePagination, minus the presentational toggles. */
export interface ClientPaginationState {
  totalRows: number;
  firstRow: number;
  lastRow: number;
  pageIndex: number;
  pageSize: number;
  totalPages: number;
  canPreviousPage: boolean;
  canNextPage: boolean;
  onPageSizeChange: (size: number) => void;
  onPageIndexChange: (index: number) => void;
  onPreviousPage: () => void;
  onNextPage: () => void;
}

/**
 * Slices an in-memory list into pages. The page index is clamped against the current row count,
 * so shrinking the list (a new filter, a refetch) never leaves the view on an empty page.
 */
export function useClientPagination<T>(rows: T[], initialPageSize = 10) {
  const [requestedPage, setRequestedPage] = useState(0);
  const [pageSize, setPageSize] = useState(Math.max(1, initialPageSize));

  const totalRows = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const pageIndex = Math.min(Math.max(0, requestedPage), totalPages - 1);

  const pageRows = useMemo(
    () => rows.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize),
    [rows, pageIndex, pageSize],
  );

  const pagination: ClientPaginationState = {
    totalRows,
    firstRow: totalRows === 0 ? 0 : pageIndex * pageSize + 1,
    lastRow: Math.min(totalRows, (pageIndex + 1) * pageSize),
    pageIndex,
    pageSize,
    totalPages,
    canPreviousPage: pageIndex > 0,
    canNextPage: pageIndex + 1 < totalPages,
    onPageSizeChange: (size) => {
      setPageSize(Math.max(1, size));
      setRequestedPage(0);
    },
    onPageIndexChange: setRequestedPage,
    onPreviousPage: () => setRequestedPage(Math.max(0, pageIndex - 1)),
    onNextPage: () => setRequestedPage(Math.min(totalPages - 1, pageIndex + 1)),
  };

  return { pageRows, pagination, resetPage: () => setRequestedPage(0) };
}
