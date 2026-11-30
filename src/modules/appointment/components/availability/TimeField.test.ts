import { describe, expect, it } from 'vitest';
import { maskTime } from './TimeField';

describe('maskTime', () => {
  it('inserts the colon after the hour digits', () => {
    expect(maskTime('1')).toBe('1');
    expect(maskTime('09')).toBe('09');
    expect(maskTime('093')).toBe('09:3');
    expect(maskTime('0930')).toBe('09:30');
  });

  it('pads an hour digit above 2 so it cannot become 80 or 90', () => {
    expect(maskTime('8')).toBe('08');
    expect(maskTime('80')).toBe('08:0');
    expect(maskTime('800')).toBe('08:00');
    expect(maskTime('930')).toBe('09:30');
  });

  it('refuses an hour above 23', () => {
    expect(maskTime('25')).toBe('2');
    expect(maskTime('24')).toBe('2');
    expect(maskTime('23')).toBe('23');
  });

  it('refuses minutes above 59', () => {
    expect(maskTime('1070')).toBe('10:0');
    expect(maskTime('1060')).toBe('10:0');
    expect(maskTime('1059')).toBe('10:59');
  });

  it('keeps a typed colon and pads a one-digit hour', () => {
    expect(maskTime('9:')).toBe('09:');
    expect(maskTime('1:3')).toBe('01:3');
    expect(maskTime('10:')).toBe('10:');
  });

  it('lets backspace remove the colon', () => {
    expect(maskTime('10')).toBe('10');
  });

  it('drops letters and extra digits', () => {
    expect(maskTime('1a4b00')).toBe('14:00');
    expect(maskTime('093055')).toBe('09:30');
  });
});
