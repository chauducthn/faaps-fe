import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useClientPagination } from './useClientPagination';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

describe('useClientPagination', () => {
  it('reports an empty list as a single page with no rows', () => {
    const { result } = renderHook(() => useClientPagination<number>([], 10));
    expect(result.current.pageRows).toEqual([]);
    expect(result.current.pagination).toMatchObject({ totalRows: 0, firstRow: 0, lastRow: 0, totalPages: 1 });
    expect(result.current.pagination.canNextPage).toBe(false);
    expect(result.current.pagination.canPreviousPage).toBe(false);
  });

  it('slices the current page and moves forward and back', () => {
    const { result } = renderHook(() => useClientPagination(range(25), 10));
    expect(result.current.pageRows).toEqual(range(10));
    act(() => result.current.pagination.onNextPage());
    expect(result.current.pageRows[0]).toBe(10);
    act(() => result.current.pagination.onNextPage());
    expect(result.current.pageRows).toEqual([20, 21, 22, 23, 24]);
    expect(result.current.pagination).toMatchObject({ firstRow: 21, lastRow: 25, canNextPage: false });
    act(() => result.current.pagination.onNextPage());
    expect(result.current.pagination.pageIndex).toBe(2);
    act(() => result.current.pagination.onPreviousPage());
    expect(result.current.pagination.pageIndex).toBe(1);
  });

  it('clamps the page when the list shrinks under it', () => {
    const { result, rerender } = renderHook(({ rows }) => useClientPagination(rows, 10), {
      initialProps: { rows: range(30) },
    });
    act(() => result.current.pagination.onPageIndexChange(2));
    rerender({ rows: range(5) });
    expect(result.current.pagination.pageIndex).toBe(0);
    expect(result.current.pageRows).toEqual(range(5));
  });

  it('returns to the first page when the page size changes or on reset', () => {
    const { result } = renderHook(() => useClientPagination(range(50), 10));
    act(() => result.current.pagination.onPageIndexChange(3));
    act(() => result.current.pagination.onPageSizeChange(25));
    expect(result.current.pagination).toMatchObject({ pageIndex: 0, pageSize: 25, totalPages: 2 });
    act(() => result.current.pagination.onNextPage());
    act(() => result.current.resetPage());
    expect(result.current.pagination.pageIndex).toBe(0);
  });

  it('ignores out-of-range jumps and non-positive sizes', () => {
    const { result } = renderHook(() => useClientPagination(range(12), 0));
    expect(result.current.pagination.pageSize).toBe(1);
    act(() => result.current.pagination.onPageIndexChange(-4));
    expect(result.current.pagination.pageIndex).toBe(0);
    act(() => result.current.pagination.onPageIndexChange(999));
    expect(result.current.pagination.pageIndex).toBe(11);
  });
});
