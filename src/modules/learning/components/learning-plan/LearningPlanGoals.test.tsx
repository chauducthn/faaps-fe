import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LearningPlanGoals, splitGoals } from './LearningPlanGoals';

describe('LearningPlanGoals', () => {
  it('reads one goal per line, older single goals included', () => {
    expect(splitGoals('Score 8+\n\n  Finish labs ')).toEqual(['Score 8+', 'Finish labs']);
    expect(splitGoals(null)).toEqual([]);
  });

  it('adds, edits and removes goals by saving the whole list', () => {
    const onSave = vi.fn();
    render(<LearningPlanGoals goals={['Score 8+', 'Finish labs']} busy={false} onSave={onSave} />);

    fireEvent.change(screen.getByLabelText('New goal'), { target: { value: '  Pass PE  ' } });
    fireEvent.click(screen.getByRole('button', { name: /Add/ }));
    expect(onSave).toHaveBeenLastCalledWith(['Score 8+', 'Finish labs', 'Pass PE']);

    fireEvent.click(screen.getByRole('button', { name: 'Remove goal: Score 8+' }));
    expect(onSave).toHaveBeenLastCalledWith(['Finish labs']);

    fireEvent.click(screen.getByRole('button', { name: 'Edit goal: Finish labs' }));
    const input = screen.getByLabelText('Edit goal 2');
    fireEvent.change(input, { target: { value: 'Finish all labs' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSave).toHaveBeenLastCalledWith(['Score 8+', 'Finish all labs']);
  });
});
