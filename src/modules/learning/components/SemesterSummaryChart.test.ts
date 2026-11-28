import { describe, expect, it } from 'vitest';
import { gpaAxis } from './SemesterSummaryChart';

describe('gpaAxis', () => {
  it('fits the axis to the GPA range with half a point of air', () => {
    expect(gpaAxis([4.1, 6.8, 6.5])).toEqual({ domain: [3, 8], ticks: [3, 4, 5, 6, 7, 8] });
  });

  it('uses even steps of 2 for a wide range and stays inside 0-10', () => {
    expect(gpaAxis([4.1, 8.8])).toEqual({ domain: [2, 10], ticks: [2, 4, 6, 8, 10] });
  });

  it('never zooms below 3 points', () => {
    const { domain } = gpaAxis([6.45, 6.5]);
    expect(domain[1] - domain[0]).toBeGreaterThanOrEqual(3);
  });

  it('falls back to the full scale without data', () => {
    expect(gpaAxis([]).domain).toEqual([0, 10]);
  });
});
