import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ChatMarkdown, parseMarkdown } from './ChatMarkdown';

const renderMd = (content: string) =>
  render(
    <MemoryRouter>
      <ChatMarkdown content={content} />
    </MemoryRouter>,
  );

describe('ChatMarkdown', () => {
  it('collapses blank lines into paragraphs and lists instead of empty space', () => {
    const blocks = parseMarkdown('Chào Nhật!\n\n\n\nKỳ này bạn nên:\n\n- **PRF192**\n\n- MAE101\n\n\nChúc may mắn');
    expect(blocks.map((b) => b.kind)).toEqual(['paragraph', 'paragraph', 'list', 'paragraph']);
    const list = blocks[2];
    expect(list.kind === 'list' && list.items.map((i) => i.text)).toEqual(['**PRF192**', 'MAE101']);
  });

  it('renders bold text, tables and in-app links without raw markdown symbols', () => {
    renderMd('Bạn cần học lại **ECI101**.\n\n| Môn | Điểm |\n|---|---|\n| PRF192 | 8.5 |\n\nXem [lộ trình](/student/study-journey).');
    expect(screen.getByText('ECI101').tagName).toBe('STRONG');
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'lộ trình' })).toHaveAttribute('href', '/student/study-journey');
    expect(screen.queryByText(/\*\*/)).not.toBeInTheDocument();
  });

  it('drops unsafe links but keeps their label', () => {
    renderMd('[click](javascript:void0) now');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('click now')).toBeInTheDocument();
  });
});
