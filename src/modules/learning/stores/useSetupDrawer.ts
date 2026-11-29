import { create } from 'zustand';

/** Curriculum setup slide-over (major, electives, transcript import), opened from the gear in the student header. */
interface SetupDrawerState {
  open: boolean;
  /** Section to scroll to when the drawer opens (links such as "Upload transcript" ask for the import). */
  focus: 'import' | null;
  openAt: (focus?: 'import' | null) => void;
  setOpen: (open: boolean) => void;
}

export const useSetupDrawer = create<SetupDrawerState>((set) => ({
  open: false,
  focus: null,
  openAt: (focus = null) => set({ open: true, focus }),
  setOpen: (open) => set(open ? { open } : { open, focus: null }),
}));

/** Query parameter that opens the drawer on arrival: `?drawer=import` or `?drawer=setup`. */
export const SETUP_DRAWER_PARAM = 'drawer';
