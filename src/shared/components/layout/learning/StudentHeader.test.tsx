import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAdvisorDrawer } from '@/modules/ai/stores/useAdvisorDrawer';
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
