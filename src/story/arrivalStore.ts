import { create } from 'zustand';

/**
 * Is the arrival on the screen? The front door starts it when a new player presses the start
 * button. It is not saved: the quest starts at the same moment, so after a reload the front
 * door offers "Continue" and the arrival does not come back.
 */
export const useArrival = create<{ playing: boolean; play(): void; end(): void }>()((set) => ({
  playing: false,
  play: () => set({ playing: true }),
  end: () => set({ playing: false }),
}));
