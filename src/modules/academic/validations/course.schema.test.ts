import { describe, expect, it } from 'vitest';
import { COURSE_CODE_PATTERN } from './course.schema';

describe('COURSE_CODE_PATTERN', () => {
  it.each(['CSD201', 'SSL101c', 'CHG401mc', 'IoT_GRA_ELE', 'NWC203c/NWC204'])('accepts %s', (code) => {
    expect(COURSE_CODE_PATTERN.test(code)).toBe(true);
  });

  it.each(['CHG401mcx', 'csd 201', '_CSD201'])('rejects %s', (code) => {
    expect(COURSE_CODE_PATTERN.test(code)).toBe(false);
  });
});
