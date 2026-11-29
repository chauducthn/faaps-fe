import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const removeAvatar = vi.fn();
vi.mock('@/shared/hooks/useAvatarUpload', () => ({
  useAvatarUpload: () => ({ uploadAvatar: vi.fn(), removeAvatar, isUploading: false, isRemoving: false }),
}));

import { ProfileHero } from './ProfileHero';

describe('ProfileHero centered layout', () => {
  it('opens a photo menu from the avatar with change and delete', async () => {
    render(<ProfileHero fullName="Pham Minh Nhat" subtitle="SE182965" avatarUrl="/a.png" layout="centered" />);

    expect(screen.queryByText('Remove photo')).not.toBeInTheDocument();
    const trigger = screen.getByRole('button', { name: 'Profile photo options' });
    await userEvent.click(trigger);

    expect(screen.getByRole('menuitem', { name: 'Change avatar' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete avatar' }));
    expect(removeAvatar).toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('offers only an upload without a photo, and Escape closes the menu without reaching the drawer', async () => {
    const drawerEscape = vi.fn();
    document.addEventListener('keydown', drawerEscape);
    render(<ProfileHero fullName="Pham Minh Nhat" subtitle="SE182965" avatarUrl={null} layout="centered" />);

    await userEvent.click(screen.getByRole('button', { name: 'Profile photo options' }));
    expect(screen.getByRole('menuitem', { name: 'Upload avatar' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Delete avatar' })).not.toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(drawerEscape).not.toHaveBeenCalled();
    document.removeEventListener('keydown', drawerEscape);
  });
});
