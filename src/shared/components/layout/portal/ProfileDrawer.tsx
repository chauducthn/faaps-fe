import type { ReactNode } from 'react';
import { SlideOver } from './SlideOver';

interface ProfileDrawerProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** Right-hand hub that shows the signed-in user's profile without leaving the current page. */
export function ProfileDrawer({ open, onClose, children }: ProfileDrawerProps) {
  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title="My profile"
      subtitle="Account details and security"
      ariaLabel="My profile"
      closeLabel="Close profile"
    >
      {children}
    </SlideOver>
  );
}
