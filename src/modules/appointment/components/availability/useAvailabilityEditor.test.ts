import { describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAvailabilityEditor } from './useAvailabilityEditor';

vi.mock('../../hooks/mutations/useAppointmentMutations', () => ({
  useConfigureAvailabilityMutation: () => ({ mutate: vi.fn(), isPending: false }),
}));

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
    // The empty template differs from the loaded one, so it counts as an unsaved change.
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

  it('skips a weekday whose existing slot overlaps the new window', () => {
    const { result } = renderHook(() => useAvailabilityEditor(template));

    act(() => result.current.addSlotsToDays([1, 4], '10:00', '12:00'));

    // Monday overlaps the existing 09:00–11:30 slot, so only Thursday is added.
    expect(result.current.slots).toHaveLength(3);
    expect(result.current.addError).toMatch(/Mon/);
  });
});
