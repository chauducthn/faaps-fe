import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { AUTO_SAVE_DELAY, useAvailabilityEditor } from './useAvailabilityEditor';

const mutate = vi.fn();

vi.mock('../../hooks/mutations/useAppointmentMutations', () => ({
  useConfigureAvailabilityMutation: () => ({ mutate, isPending: false }),
}));

vi.mock('@/modules/auth/stores/useAuth', () => ({
  useAuth: (select: (s: { user: { id: string } }) => unknown) => select({ user: { id: 'advisor-1' } }),
}));

beforeEach(() => {
  mutate.mockReset();
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

const template = [
  { dayOfWeek: 1 as const, startTime: '09:00', endTime: '11:30' },
  { dayOfWeek: 2 as const, startTime: '12:00', endTime: '15:00' },
];

describe('useAvailabilityEditor', () => {
  it('starts from the loaded template', () => {
    const { result } = renderHook(() => useAvailabilityEditor(template));
    expect(result.current.slots).toHaveLength(2);
    expect(result.current.enabled.has(1)).toBe(true);
    expect(result.current.dirty).toBe(false);
  });

  it('reset drops every slot and closes every day', () => {
    const { result } = renderHook(() => useAvailabilityEditor(template));

    act(() => result.current.handleReset());

    expect(result.current.slots).toHaveLength(0);
    expect(result.current.enabled.size).toBe(0);
    // The empty template differs from the published one, so it is waiting to be saved.
    expect(result.current.dirty).toBe(true);
  });

  it('adds the same window to several weekdays at once', () => {
    const { result } = renderHook(() => useAvailabilityEditor([]));

    act(() => result.current.addSlotsToDays([1, 3], '09:00', '11:00'));

    expect(result.current.slots).toHaveLength(2);
    expect(result.current.slots[0]).toMatchObject({
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '11:00',
    });
    expect(result.current.enabled.has(3)).toBe(true);
  });

  it('refuses a window that ends before it starts', () => {
    const { result } = renderHook(() => useAvailabilityEditor([]));

    act(() => result.current.addSlotsToDays([1], '11:00', '09:00'));

    expect(result.current.slots).toHaveLength(0);
    expect(result.current.addError).toMatch(/end time must be after/i);
  });

  it('refuses a window that ends after 20:00', () => {
    const { result } = renderHook(() => useAvailabilityEditor([]));

    act(() => result.current.addSlotsToDays([1], '19:30', '21:00'));

    expect(result.current.slots).toHaveLength(0);
    expect(result.current.addError).toMatch(/20:00/);
  });

  it('merges a window that overlaps an existing one on the same day', () => {
    const { result } = renderHook(() => useAvailabilityEditor(template));

    act(() => result.current.addSlotsToDays([1, 4], '10:00', '12:00'));

    // Monday 09:00–11:30 + 10:00–12:00 becomes 09:00–12:00; Thursday gets a new window.
    expect(result.current.slots).toHaveLength(3);
    expect(result.current.grouped.get(1)).toEqual([{ dayOfWeek: 1, startTime: '09:00', endTime: '12:00' }]);
    expect(result.current.addError).toBeNull();
  });

  it('merges back-to-back windows and keeps real gaps apart', () => {
    const { result } = renderHook(() => useAvailabilityEditor([]));

    act(() => result.current.addSlotsToDays([2], '09:00', '10:00'));
    act(() => result.current.addSlotsToDays([2], '10:00', '13:00'));
    act(() => result.current.addSlotsToDays([2], '14:00', '17:00'));

    expect(result.current.grouped.get(2)).toEqual([
      { dayOfWeek: 2, startTime: '09:00', endTime: '13:00' },
      { dayOfWeek: 2, startTime: '14:00', endTime: '17:00' },
    ]);
  });
  it('switching a day off keeps its windows and switching it on restores them', () => {
    const { result } = renderHook(() => useAvailabilityEditor(template));

    act(() => result.current.toggleDay(1));

    expect(result.current.enabled.has(1)).toBe(false);
    expect(result.current.grouped.get(1)).toHaveLength(1);
    // Monday is no longer published, so the draft differs from the saved template.
    expect(result.current.dirty).toBe(true);

    act(() => result.current.toggleDay(1));

    expect(result.current.enabled.has(1)).toBe(true);
    expect(result.current.grouped.get(1)).toEqual([{ dayOfWeek: 1, startTime: '09:00', endTime: '11:30' }]);
    expect(result.current.dirty).toBe(false);
  });
  it('auto-saves only the days that are switched on', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useAvailabilityEditor(template));

    act(() => result.current.toggleDay(1));
    expect(mutate).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(AUTO_SAVE_DELAY));

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate.mock.calls[0][0]).toEqual({
      slots: [{ dayOfWeek: 2, startTime: '12:00', endTime: '15:00' }],
    });
  });

  it('keeps the windows of a switched-off day after saving and reopening', () => {
    const first = renderHook(() => useAvailabilityEditor(template));
    act(() => first.result.current.toggleDay(1));
    first.unmount();

    // The server now only has Tuesday; Monday's window comes back from storage, switched off.
    const published = [{ dayOfWeek: 2 as const, startTime: '12:00', endTime: '15:00' }];
    const { result } = renderHook(() => useAvailabilityEditor(published));

    expect(result.current.enabled.has(1)).toBe(false);
    expect(result.current.grouped.get(1)).toEqual([{ dayOfWeek: 1, startTime: '09:00', endTime: '11:30' }]);
    expect(result.current.dirty).toBe(false);

    act(() => result.current.toggleDay(1));
    expect(result.current.enabled.has(1)).toBe(true);
    expect(result.current.dirty).toBe(true);
  });

  it('closing before the auto-save fires still publishes the last change', () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useAvailabilityEditor(template));

    act(() => result.current.removeSlot(2, '12:00'));
    unmount();

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate.mock.calls[0][0]).toEqual({
      slots: [{ dayOfWeek: 1, startTime: '09:00', endTime: '11:30' }],
    });
  });

  it('undo after reset brings the previous draft back', () => {
    const { result } = renderHook(() => useAvailabilityEditor(template));

    let previous: ReturnType<typeof result.current.handleReset> | undefined;
    act(() => {
      previous = result.current.handleReset();
    });
    act(() => result.current.restore(previous!));

    expect(result.current.slots).toHaveLength(2);
    expect(result.current.dirty).toBe(false);
  });
});
