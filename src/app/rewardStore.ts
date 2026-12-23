import { create } from 'zustand';

export interface Reward {
  id: number;
  wordId: string;
  objectId: string;
}

/** The word that flies to its object now (art bible 5.6). One at a time. */
export const useRewardStore = create<{
  reward: Reward | null;
  show: (wordId: string, objectId: string) => void;
  clear: (id: number) => void;
}>()((set) => ({
  reward: null,
  show: (wordId, objectId) =>
    set((s) => ({ reward: { id: (s.reward?.id ?? 0) + 1, wordId, objectId } })),
  clear: (id) => set((s) => (s.reward?.id === id ? { reward: null } : s)),
}));
