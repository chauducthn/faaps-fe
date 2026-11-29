import { create } from 'zustand';

/** The three tabs of Curriculum setup. */
export type SetupDrawerTab = 'curriculum' | 'import' | 'goals';

/**
 * Curriculum setup slide-over, opened from the gear in the student header: major, curriculum and electives;
 * transcript import; Study Journey goals.
 */
interface SetupDrawerState {
  open: boolean;
  /** The tab a link asked for (e.g. "Upload transcript" asks for the import); null keeps the last tab. */
  focus: SetupDrawerTab | null;
  tab: SetupDrawerTab;
  openAt: (focus?: SetupDrawerTab | null) => void;
  setTab: (tab: SetupDrawerTab) => void;
  setOpen: (open: boolean) => void;
}

export const useSetupDrawer = create<SetupDrawerState>((set, get) => ({
  open: false,
  focus: null,
  tab: 'curriculum',
  openAt: (focus = null) => set({ open: true, focus, tab: focus ?? get().tab }),
  setTab: (tab) => set({ tab }),
  setOpen: (open) => set(open ? { open } : { open, focus: null }),
}));

/** Query parameter that opens the drawer on arrival: `?drawer=import`, `?drawer=goals` or `?drawer=setup`. */
export const SETUP_DRAWER_PARAM = 'drawer';
