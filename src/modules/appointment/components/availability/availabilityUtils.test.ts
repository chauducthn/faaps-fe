import { describe, expect, it } from 'vitest';
import { isValidTime, normalizeTime, toMinutes } from './availabilityUtils';

describe('normalizeTime', () => {
  it('pads a bare hour', () => {
    expect(normalizeTime('9')).toBe('09:00');
    expect(normalizeTime('09')).toBe('09:00');
  });

  it('pads the minutes of a half-written time', () => {
    expect(normalizeTime('9:0')).toBe('09:00');
    expect(normalizeTime('9:5')).toBe('09:05');
  });

  it('reads four digits without a colon', () => {
    expect(normalizeTime('0930')).toBe('09:30');
    expect(normalizeTime('1400')).toBe('14:00');
  });

  it('keeps a valid time as it is', () => {
    expect(normalizeTime('09:30')).toBe('09:30');
    expect(normalizeTime('20:00')).toBe('20:00');
  });

  it('rejects text that is not a time', () => {
    expect(normalizeTime('')).toBe('');
    expect(normalizeTime('abc')).toBe('');
    expect(normalizeTime('25:00')).toBe('');
    expect(normalizeTime('09:70')).toBe('');
  });
});

describe('isValidTime', () => {
  it('accepts a well-formed time', () => {
    expect(isValidTime('00:00')).toBe(true);
    expect(isValidTime('23:59')).toBe(true);
  });

  it('rejects a half-typed time', () => {
    expect(isValidTime('9:30')).toBe(false);
    expect(isValidTime('0930')).toBe(false);
    expect(isValidTime('')).toBe(false);
  });
});

describe('toMinutes', () => {
  it('turns a time into minutes since midnight', () => {
    expect(toMinutes('00:00')).toBe(0);
    expect(toMinutes('09:30')).toBe(570);
    expect(toMinutes('20:00')).toBe(1200);
  });
});
