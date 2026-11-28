import { create } from 'zustand';

/**
 * The Advisor Assistant slide-over, opened from the student header on any page. The open chat is kept here so
 * closing and reopening the drawer returns to the same conversation.
 */
interface AdvisorDrawerState {
  open: boolean;
  activeId: string | null;
  /** True after "New chat": an empty chat is shown, and it is only created when the first message is sent. */
  draftingNew: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  setActiveId: (id: string | null) => void;
  startNewChat: () => void;
}

export const useAdvisorDrawer = create<AdvisorDrawerState>((set) => ({
  open: false,
  activeId: null,
  draftingNew: false,
  setOpen: (open) => set({ open }),
  toggle: () => set((s) => ({ open: !s.open })),
  setActiveId: (activeId) => set({ activeId, draftingNew: false }),
  startNewChat: () => set({ activeId: null, draftingNew: true }),
}));

/** Router state that opens the drawer on arrival (used by the old /student/ai-chat URL). */
export const OPEN_ADVISOR_STATE = { openAdvisor: true } as const;

export function wantsAdvisorOpen(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as { openAdvisor?: unknown }).openAdvisor === true;
}
