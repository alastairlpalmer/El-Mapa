import { create } from 'zustand';

/** What is outside the story: Rosa's lantern, Los recados, the word workshop, a talk with people, and a visit to a finished place. */
export type Mode = 'lantern' | 'messages' | 'workshop' | 'talk' | 'visit';

interface ModeState {
  mode: Mode | null;
  /** The place that the game shows. `null` = the scene of the home. */
  sceneId: string | null;
  /** The person who speaks or listens in that place. */
  person: string | null;
  /** `visit` only: the finished quest whose place this is. */
  questId: string | null;
  /** The player comes back from a visit: the map opens again. */
  backToMap: boolean;
  enter: (mode: Mode, questId?: string | null) => void;
  goTo: (sceneId: string | null, person?: string | null) => void;
  leave: () => void;
  mapOpened: () => void;
}

export const useModeStore = create<ModeState>()((set) => ({
  mode: null,
  sceneId: null,
  person: null,
  questId: null,
  backToMap: false,
  enter: (mode, questId = null) => set({ mode, sceneId: null, person: null, questId }),
  goTo: (sceneId, person = null) => set({ sceneId, person }),
  leave: () =>
    set((s) => ({
      mode: null,
      sceneId: null,
      person: null,
      questId: null,
      backToMap: s.mode === 'visit',
    })),
  mapOpened: () => set({ backToMap: false }),
}));
