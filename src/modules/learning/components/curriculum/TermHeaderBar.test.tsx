import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TermHeaderBar } from './TermHeaderBar';

const bar = (p: Partial<Parameters<typeof TermHeaderBar>[0]>) =>
  render(<TermHeaderBar label="Prep 1" passed={5} total={5} credits={6} failed={0} studying={0} {...p} />);

describe('TermHeaderBar', () => {
  it('names the term and how it stands', () => {
    bar({});
    expect(screen.getByRole('heading', { name: 'Prep 1' })).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('5/5 passed · 6 cr')).toBeInTheDocument();
  });

  it.each([
    [{ passed: 4, failed: 1 }, '1 to retake'],
    [{ passed: 2, studying: 3 }, 'In progress'],
    [{ passed: 0 }, 'Upcoming'],
  ])('shows %o as "%s"', (p, word) => {
    bar(p);
    expect(screen.getByText(word)).toBeInTheDocument();
  });
});
