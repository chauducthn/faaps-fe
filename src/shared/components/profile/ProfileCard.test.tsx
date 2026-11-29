import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileCard } from './ProfileCard';

describe('ProfileCard collapsible', () => {
  it('starts closed, opens on click and keeps the content mounted', async () => {
    render(
      <ProfileCard title="Change password" description="At least 8 characters" collapsible>
        <input aria-label="Current password" defaultValue="typed" />
      </ProfileCard>,
    );

    const toggle = screen.getByRole('button', { name: /Change password/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByLabelText('Current password')).not.toBeVisible();

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Current password')).toBeVisible();

    await userEvent.click(toggle);
    expect(screen.getByLabelText('Current password')).toHaveValue('typed');
  });
});
