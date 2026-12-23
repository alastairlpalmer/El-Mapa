import { create } from 'zustand';

/** If the night game is open, and the place it shows. `null` = the scene of the home. */
export const useLanternStore = create<{
  open: boolean;
  sceneId: string | null;
  enter: () => void;
  goTo: (sceneId: string | null) => void;
  leave: () => void;
}>()((set) => ({
  open: false,
  sceneId: null,
  enter: () => set({ open: true, sceneId: null }),
  goTo: (sceneId) => set({ sceneId }),
  leave: () => set({ open: false, sceneId: null }),
}));
