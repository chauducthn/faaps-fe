import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAdvisorDrawer } from '@/modules/ai/stores/useAdvisorDrawer';
import { useSetupDrawer } from '@/modules/learning/stores/useSetupDrawer';
import { StudentHeaderExtra } from './StudentHeader';

vi.mock('./StudentNotificationBell', () => ({ StudentNotificationBell: () => null }));
vi.mock('@/modules/ai/components/ChatPanel', () => ({
  ChatPanel: ({ onClose }: { onClose: () => void }) => (
    <button type="button" onClick={onClose}>
      close chat
    </button>
  ),
}));

const renderHeader = (state?: unknown) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[{ pathname: '/student', state }]}>
        <StudentHeaderExtra />
      </MemoryRouter>
    </QueryClientProvider>,
  );

afterEach(() => useAdvisorDrawer.setState({ open: false, activeId: null }));

describe('Advisor Assistant in the student header', () => {
  it('slides the chat in from the header icon and closes with Escape', () => {
    renderHeader();
    expect(screen.queryByRole('dialog', { name: 'Advisor Assistant' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Advisor Assistant' }));
    expect(screen.getByRole('dialog', { name: 'Advisor Assistant' })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Advisor Assistant' })).not.toBeInTheDocument();
  });

  it('opens on arrival from the old chat URL', () => {
    renderHeader({ openAdvisor: true });
    expect(screen.getByRole('dialog', { name: 'Advisor Assistant' })).toBeInTheDocument();
  });
});

vi.mock('@/modules/learning/components/MajorCurriculumCard', () => ({ MajorCurriculumCard: () => <p>major card</p> }));
vi.mock('@/modules/learning/components/FlmPreferencesCard', () => ({ FlmPreferencesCard: () => <p>electives card</p> }));
vi.mock('@/modules/learning/components/TranscriptImport', () => ({ TranscriptImport: () => <p>transcript import</p> }));

describe('Curriculum setup in the student header', () => {
  afterEach(() => useSetupDrawer.setState({ open: false, focus: null, tab: 'curriculum' }));

  it('opens on the Curriculum tab from the gear and switches to Import', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/student']}>
          <StudentHeaderExtra />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Curriculum setup' }));
    const dialog = screen.getByRole('dialog', { name: 'Curriculum setup' });
    expect(screen.getByRole('tab', { name: /Curriculum/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /Goals/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Import/ }));
    expect(dialog).toHaveTextContent('transcript import');
  });

  it('opens at the import from an "Upload transcript" link', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/student/curriculum?drawer=import']}>
          <StudentHeaderExtra />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByRole('dialog', { name: 'Curriculum setup' })).toBeInTheDocument();
    expect(useSetupDrawer.getState().focus).toBe('import');
    expect(screen.getByText('transcript import')).toBeInTheDocument();
  });
});
