// Slide-over that hosts the weekly availability editor.
//
// It follows the same anatomy as the profile drawer: a right-hand panel over the page,
// opened from the header, so the advisor configures their bookable windows without
// leaving the calendar.

import { SlideOver } from '@/shared/components/layout/portal/SlideOver';
import { AvailabilityEditor } from './AvailabilityEditor';
import type { AvailabilitySlot } from '../types/appointment';

interface AvailabilityDrawerProps {
  open: boolean;
  onClose: () => void;
  /** The advisor's current weekly template, when it is already loaded. */
  slots?: AvailabilitySlot[];
}

export function AvailabilityDrawer({ open, onClose, slots }: AvailabilityDrawerProps) {
  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title="Weekly availability"
      subtitle="The windows students can book"
      ariaLabel="Weekly availability"
      closeLabel="Close availability"
      panelClassName="max-w-[32rem]"
    >
      <AvailabilityEditor initialSlots={slots} />
    </SlideOver>
  );
}
