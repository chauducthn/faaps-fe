import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatHistoryMenu } from './ChatHistoryMenu';

const setup = () => {
  const props = { onSelect: vi.fn(), onDelete: vi.fn(), onClose: vi.fn() };
  render(
    <ChatHistoryMenu
      conversations={[{ id: 'c1', title: 'Retake ECI101' }, { id: 'c2', title: null }]}
      activeId="c1"
      isLoading={false}
      deletingId={null}
      {...props}
    />,
  );
  return props;
};

describe('ChatHistoryMenu', () => {
  it('lists only chat names with a delete button each', () => {
    setup();
    expect(screen.getByRole('menuitem', { name: 'Retake ECI101' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'New Advising Chat' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Delete chat/ })).toHaveLength(2);
  });

  it('deletes at once, without a confirmation, and opens a chat on click', () => {
    const props = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Delete chat Retake ECI101' }));
    expect(props.onDelete).toHaveBeenCalledWith('c1');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: 'New Advising Chat' }));
    expect(props.onSelect).toHaveBeenCalledWith('c2');
  });

  it('closes on Escape and on a click outside', () => {
    const props = setup();
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.mouseDown(document.body);
    expect(props.onClose).toHaveBeenCalledTimes(2);
  });
});
