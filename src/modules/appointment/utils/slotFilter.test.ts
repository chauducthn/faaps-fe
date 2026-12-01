import { describe, expect, it } from 'vitest';
import { classifySlotPeriod, filterSlotsByWindow, toggleContiguousShift, toggleContiguousSlot } from './slotFilter';

const slot = (hhmmStart: string, hhmmEnd: string) => ({
  startTime: `2026-12-01T${hhmmStart}:00`,
  endTime: `2026-12-01T${hhmmEnd}:00`,
});

describe('slotFilter', () => {
  it('splits the day into three 8-hour shifts', () => {
    expect(classifySlotPeriod('2026-12-01T02:30:00')).toBe('morning');
    expect(classifySlotPeriod('2026-12-01T07:30:00')).toBe('morning');
    expect(classifySlotPeriod('2026-12-01T08:00:00')).toBe('afternoon');
    expect(classifySlotPeriod('2026-12-01T15:30:00')).toBe('afternoon');
    expect(classifySlotPeriod('2026-12-01T16:00:00')).toBe('evening');
    expect(classifySlotPeriod('2026-12-01T23:00:00')).toBe('evening');
  });

  it('filters slots by a custom time window and includes odd-minute overlaps', () => {
    const slots = [
      slot('01:00', '01:30'),
      slot('07:00', '07:30'),
      slot('07:30', '08:00'),
      slot('09:00', '09:30'),
      slot('10:30', '11:00'),
      slot('14:00', '14:30'),
    ];
    expect(filterSlotsByWindow(slots, { from: '08:30', to: '11:00' }).map((s) => s.startTime)).toEqual([
      '2026-12-01T09:00:00',
      '2026-12-01T10:30:00',
    ]);
    // Odd time 07:13 falls inside 07:00–07:30 so the 07:00 shift is still included.
    expect(filterSlotsByWindow(slots, { from: '07:13', to: '07:45' }).map((s) => s.startTime)).toEqual([
      '2026-12-01T07:00:00',
      '2026-12-01T07:30:00',
    ]);
  });

  it('allows selecting multiple contiguous shifts only', () => {
    expect(toggleContiguousShift(['morning'], 'afternoon')).toEqual(['morning', 'afternoon']);
    expect(toggleContiguousShift(['morning', 'afternoon'], 'evening')).toEqual(['morning', 'afternoon', 'evening']);
    expect(toggleContiguousShift(['morning', 'afternoon', 'evening'], 'morning')).toEqual(['afternoon', 'evening']);
    expect(toggleContiguousShift(['morning', 'afternoon', 'evening'], 'afternoon')).toEqual(['afternoon']);
    // Non-adjacent jump switches instead of creating a gap.
    expect(toggleContiguousShift(['morning'], 'evening')).toEqual(['evening']);
  });

  it('auto-fills contiguous slots in between up to 4 and resets across gaps', () => {
    const slots = [
      slot('09:00', '09:30'),
      slot('09:30', '10:00'),
      slot('10:00', '10:30'),
      slot('10:30', '11:00'),
      slot('11:00', '11:30'),
      slot('12:00', '12:30'),
    ];
    // Select slot 0 then slot 3 -> auto-fills 0, 1, 2, 3 (4 contiguous slots)
    let picked = toggleContiguousSlot([], slots[0].startTime, slots);
    picked = toggleContiguousSlot(picked, slots[3].startTime, slots);
    expect(picked).toEqual([slots[0].startTime, slots[1].startTime, slots[2].startTime, slots[3].startTime]);
    // 5th contiguous slot is ignored (max 4)
    expect(toggleContiguousSlot(picked, slots[4].startTime, slots)).toHaveLength(4);
    // Slot across a gap (11:30..12:00 missing) starts a fresh single selection
    expect(toggleContiguousSlot(picked, slots[5].startTime, slots)).toEqual([slots[5].startTime]);
    // Clicking an edge shrinks the range
    expect(toggleContiguousSlot(picked, slots[0].startTime, slots)).toEqual([
      slots[1].startTime,
      slots[2].startTime,
      slots[3].startTime,
    ]);
  });
});
