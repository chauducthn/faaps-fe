import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import { AttemptHistoryTag } from './AttemptHistoryTag';

const attempt = (n: number, term: string, score: number, status: string, code = 'ECI101'): TranscriptRow => ({
  id: `r${n}`, courseCode: code, courseName: 'Electronics', credits: 3, semesterCode: term, semesterName: term,
  finalScore: score, status, attemptNumber: n, creditsEarned: status === 'PASSED' ? 3 : 0,
});

describe('AttemptHistoryTag', () => {
  it('shows only the latest attempt and lists every attempt on click', () => {
    render(<AttemptHistoryTag courseCode="ECI101" attempts={[attempt(2, 'FA2026', 10, 'PASSED'), attempt(1, 'SU2025', 0, 'FAILED')]} />);
    const tag = screen.getByRole('button', { name: /latest FA2026, Passed 10.0/ });
    expect(tag).toHaveTextContent('FA2026');
    expect(tag).not.toHaveTextContent('SU2025');
    expect(tag).toHaveTextContent('(2 tries)');

    fireEvent.click(tag);
    const rows = within(screen.getByRole('dialog', { name: 'ECI101 attempt history' })).getAllByRole('listitem');
    expect(rows.map((r) => r.textContent)).toEqual(['SU2025Attempt 10.0Failed', 'FA2026Attempt 210.0Passed']);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('names the course an attempt was taken under when it differs', () => {
    render(<AttemptHistoryTag courseCode="IOT102" attempts={[attempt(1, 'SP2025', 7, 'PASSED', 'IoT102t')]} />);
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText('Attempt 1 · as IoT102t')).toBeInTheDocument();
  });
});
