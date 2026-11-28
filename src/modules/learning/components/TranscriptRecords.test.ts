import { describe, expect, it } from 'vitest';
import { termSortKey } from './TranscriptRecords';

describe('termSortKey', () => {
  it('orders real terms from the past to the present', () => {
    const terms = ['FA2025', 'SP2023', 'SU2023', 'FA2022', 'SP2025'];
    expect([...terms].sort((a, b) => termSortKey(a) - termSortKey(b))).toEqual([
      'FA2022', 'SP2023', 'SU2023', 'SP2025', 'FA2025',
    ]);
  });

  it('puts courses not taken yet after every real term, in curriculum order', () => {
    const terms = ['Sem 7', 'FA2026', 'Prep', 'Sem 5'];
    expect([...terms].sort((a, b) => termSortKey(a) - termSortKey(b))).toEqual(['FA2026', 'Prep', 'Sem 5', 'Sem 7']);
  });
});
