import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import type { TermTab } from './curriculumCourseHelpers';
import { CurriculumTermBar, type TermTimeLabel } from './CurriculumTermBar';

const tab = (id: string, label: string, sem: number, passed = 0, total = 0): TermTab => ({
  id,
  label,
  sem,
  courses: Array.from({ length: total }, (_, i) => ({ code: `${id}-${i}` }) as TermTab['courses'][number]),
  credits: total * 3,
  passed,
  allPassed: total > 0 && passed === total,
});

const tabs = [
  tab('real-SP2026', 'SP2026', 0, 3, 3),
  tab('real-SU2026', 'SU2026 · OJT', 0, 1, 1),
  tab('real-FA2026', 'FA2026', 0, 0, 2),
  tab('draft-current', 'Draft · SP2027', 99, 0, 4),
  tab('plan-8', 'Plan Sem 8', 8, 0, 5),
];
const labels = new Map<string, TermTimeLabel>([
  ['real-SP2026', { short: 'SP26' }],
  ['real-SU2026', { short: 'SU26', note: 'OJT' }],
  ['real-FA2026', { short: 'FA26' }],
  ['draft-current', { short: 'SP27', note: 'Draft' }],
  ['plan-8', { short: 'SU27', note: 'Plan' }],
]);

function Harness({ initial = 'real-FA2026' }: { initial?: string }) {
  const [active, setActive] = useState(initial);
  return (
    <CurriculumTermBar
      termTabs={tabs}
      activeTabId={active}
      isSearching={false}
      draggingCourse={null}
      dragOverSem={null}
      regularBlocks={[]}
      allTabId="__all__"
      windowed={{ nowTabId: 'real-FA2026', labels }}
      validatePlacement={() => ({ eligible: true, suggestedMode: 'DEFAULT' }) as never}
      onSelectTab={setActive}
      onSetDragOverSem={vi.fn()}
      onDropToTerm={vi.fn()}
    />
  );
}

const shown = () => screen.getAllByRole('tab').map((el) => el.textContent);
const strip = () => screen.getByRole('tablist', { name: 'Semesters' });
/** The middle visible slot of the sliding track (slots 0 and 4 are the hidden ones either side). */
const middle = () => strip().firstElementChild!.children[2].firstElementChild!;

describe('CurriculumTermBar time window', () => {
  it('shows previous · current · next by time, with no arrows, dots or counts', () => {
    render(<Harness />);
    expect(shown()).toEqual(['All', 'SU26OJT', 'FA26', 'SP27Draft']);
    expect(screen.queryByRole('button', { name: /terms/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/\d+\/\d+/)).not.toBeInTheDocument();
  });

  it('scrolling selects the next term, keeps it in the middle and loops past the last term', () => {
    // Each notch lands after the wheel cooldown.
    vi.useFakeTimers({ toFake: ['Date'] });
    const notch = (at: number) => {
      vi.setSystemTime(at);
      fireEvent.wheel(strip(), { deltaY: 100 });
    };
    render(<Harness />);
    notch(1000);
    expect(screen.getByRole('tab', { name: /SP27/ })).toHaveAttribute('aria-selected', 'true');
    expect(shown()).toEqual(['All', 'FA26', 'SP27Draft', 'SU27Plan']);

    notch(2000);
    // The last term stays in the middle, and the first term follows it.
    expect(shown()).toEqual(['All', 'SP27Draft', 'SU27Plan', 'SP26']);
    expect(middle()).toHaveAttribute('aria-selected', 'true');

    notch(3000);
    expect(screen.getByRole('tab', { name: /SP26/ })).toHaveAttribute('aria-selected', 'true');
    expect(shown()).toEqual(['All', 'SU27Plan', 'SP26', 'SU26OJT']);
    vi.useRealTimers();
  });

  it('moves one term per trackpad swipe, momentum included', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    render(<Harness />);
    // One swipe: 40 small events 16 ms apart (about 0.6 s of finger and momentum).
    for (let i = 0; i < 40; i++) {
      vi.setSystemTime(10_000 + i * 16);
      fireEvent.wheel(strip(), { deltaY: 12 });
    }
    expect(middle()).toHaveTextContent('SP27');

    // A pause, then a second swipe moves one more term.
    for (let i = 0; i < 10; i++) {
      vi.setSystemTime(11_000 + i * 16);
      fireEvent.wheel(strip(), { deltaY: 12 });
    }
    expect(middle()).toHaveTextContent('SU27');
    vi.useRealTimers();
  });

  it('light swipes in quick succession each move one term; their momentum does not', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    render(<Harness initial="real-SP2026" />);
    let clock = 20_000;
    const swipe = (deltas: number[]) => {
      for (const d of deltas) {
        clock += 16;
        vi.setSystemTime(clock);
        fireEvent.wheel(strip(), { deltaY: d });
      }
    };
    // A light swipe and its fading momentum, then a second light swipe before the momentum has died out.
    swipe([2, 4, 6, 8, 6, 4, 3, 2, 2, 1, 1, 1, 1]);
    expect(middle()).toHaveTextContent('SU26');
    swipe([3, 6, 9, 7, 5, 3, 2, 1, 1, 1]);
    expect(middle()).toHaveTextContent('FA26');
    // A long momentum tail on its own adds nothing.
    swipe(Array.from({ length: 30 }, () => 1));
    expect(middle()).toHaveTextContent('FA26');
    // Swiping back flips the direction and moves back one term.
    swipe([-3, -6, -9, -6, -3]);
    expect(middle()).toHaveTextContent('SU26');
    vi.useRealTimers();
  });

  it('keeps the first term in the middle with the last term before it', () => {
    render(<Harness initial="real-SP2026" />);
    expect(shown()).toEqual(['All', 'SU27Plan', 'SP26', 'SU26OJT']);
    expect(middle()).toHaveAttribute('aria-selected', 'true');
  });

  it('clicking a neighbour selects it and brings it to the middle; arrow keys move along', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('tab', { name: /SU26/ }));
    expect(shown()).toEqual(['All', 'SP26', 'SU26OJT', 'FA26']);
    expect(middle()).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(strip(), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /FA26/ })).toHaveAttribute('aria-selected', 'true');
    expect(middle()).toHaveAttribute('aria-selected', 'true');
  });

  it('outlines the current term and names it in the tooltip', () => {
    render(<Harness initial="draft-current" />);
    const now = screen.getByRole('tab', { name: /FA26/ });
    expect(now.className).toContain('ring-brand/40');
    expect(now).toHaveAttribute('title', expect.stringContaining('current term'));
  });

  it('slides the track one slot and eases back instead of swapping labels', async () => {
    render(<Harness />);
    const track = strip().firstElementChild as HTMLElement;
    // jsdom has no layout: give the slots a real step so the slide can be measured.
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft');
    Object.defineProperty(HTMLElement.prototype, 'offsetLeft', {
      configurable: true,
      get(this: HTMLElement) {
        return this.parentElement === track ? Array.from(track.children).indexOf(this) * 110 : 0;
      },
    });
    await userEvent.click(screen.getByRole('tab', { name: /SP27/ }));
    expect(track.style.transform).toBe('translateX(0)');
    expect(track.style.transition).toContain('transform');
    if (original) Object.defineProperty(HTMLElement.prototype, 'offsetLeft', original);
  });

  it('keeps Reset as an icon beside the strip, disabled when there is nothing to reset', async () => {
    const onResetAll = vi.fn();
    const bar = (placementCount: number) => (
      <CurriculumTermBar
        termTabs={tabs}
        activeTabId="real-FA2026"
        isSearching={false}
        draggingCourse={null}
        dragOverSem={null}
        regularBlocks={[]}
        windowed={{ nowTabId: 'real-FA2026', labels }}
        placementCount={placementCount}
        onResetAll={onResetAll}
        validatePlacement={() => ({ eligible: true, suggestedMode: 'DEFAULT' }) as never}
        onSelectTab={vi.fn()}
        onSetDragOverSem={vi.fn()}
        onDropToTerm={vi.fn()}
      />
    );
    const { rerender } = render(bar(0));
    // Always there; disabled with nothing to reset.
    expect(screen.getByRole('button', { name: 'Reset plan (nothing to reset)' })).toBeDisabled();

    rerender(bar(1));
    const reset = screen.getByRole('button', { name: 'Reset plan (1 change)' });
    expect(reset).not.toHaveTextContent('Reset');
    await userEvent.click(reset);
    expect(onResetAll).toHaveBeenCalled();
  });
});

