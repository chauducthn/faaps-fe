// Lets the advisor header open the weekly availability drawer from anywhere in the portal.
//
// The button lives in the header, the drawer lives in the advisor layout, so a tiny
// context connects the two without lifting state through the router.

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Gear } from '@phosphor-icons/react';
import { AvailabilityDrawer } from '../../appointment/components/AvailabilityDrawer';
import { useAdvisorAvailability } from '../../appointment/hooks/queries/useAppointmentQueries';

const ICON_BUTTON =
  'inline-flex size-9 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-line-soft ' +
  'hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [&_svg]:size-[18px]';

interface AvailabilityDrawerState {
  open: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const AvailabilityDrawerContext = createContext<AvailabilityDrawerState | null>(null);

/** Header button that opens the availability drawer. */
export function AdvisorAvailabilityButton() {
  const state = useContext(AvailabilityDrawerContext);
  if (!state) return null;

  return (
    <button
      type="button"
      onClick={state.openDrawer}
      aria-label="Weekly availability"
      title="Weekly availability"
      className={ICON_BUTTON}
    >
      <Gear aria-hidden />
    </button>
  );
}

/** Hosts the availability drawer and shares its open state with the header button. */
export function AdvisorAvailabilityProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const query = useAdvisorAvailability();

  const openDrawer = useCallback(() => setOpen(true), []);
  const closeDrawer = useCallback(() => setOpen(false), []);

  const value = useMemo(
    () => ({ open, openDrawer, closeDrawer }),
    [open, openDrawer, closeDrawer],
  );

  return (
    <AvailabilityDrawerContext.Provider value={value}>
      {children}
      <AvailabilityDrawer open={open} onClose={closeDrawer} slots={query.data} />
    </AvailabilityDrawerContext.Provider>
  );
}
