import { create } from 'zustand';

/** The games outside the story: Rosa's lantern, and Los recados. */
export type Mode = 'lantern' | 'messages';

interface ModeState {
  mode: Mode | null;
  /** The place that the game shows. `null` = the scene of the home. */
  sceneId: string | null;
  /** The person who speaks or listens in that place. */
  person: string | null;
  enter: (mode: Mode) => void;
  goTo: (sceneId: string | null, person?: string | null) => void;
  leave: () => void;
}

export const useModeStore = create<ModeState>()((set) => ({
  mode: null,
  sceneId: null,
  person: null,
  enter: (mode) => set({ mode, sceneId: null, person: null }),
  goTo: (sceneId, person = null) => set({ sceneId, person }),
  leave: () => set({ mode: null, sceneId: null, person: null }),
}));
