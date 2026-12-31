/** Does the opening film play, and how far is it? The switch is kept on this device. */
import { create } from 'zustand';
import { openedForRecovery } from '@/services/auth';

const ON_KEY = 'el-mapa.opening';
const STILL_KEY = 'el-mapa.reduced-motion';
const SKIP_ONCE_KEY = 'el-mapa.opening-seen';

/**
 * - film: only the film is on the screen.
 * - title: the title stands still, so the painted scene can load behind it.
 * - leaving: the film fades, and the game is behind it.
 */
export type OpeningStage = 'film' | 'title' | 'leaving' | 'done';

function read(key: string, storage: () => Storage = () => localStorage): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null; // Private mode.
  }
}
function write(key: string, value: string, storage: () => Storage = () => localStorage): void {
  try {
    storage().setItem(key, value);
  } catch {
    // Private mode: the choice works until the page closes.
  }
}

/** The film plays on every load of the page, but not when the player is in the middle of something. */
export function firstStage(search: string, mode: string): OpeningStage {
  const seen = read(SKIP_ONCE_KEY, () => sessionStorage) !== null;
  if (seen) sessionStorage.removeItem(SKIP_ONCE_KEY);
  const asked = new URLSearchParams(search).get('opening');
  if (asked === 'on') return 'film';
  // The end-to-end tests play quests. They ask for the film when they want it.
  if (asked === 'off' || mode === 'e2e' || mode === 'test') return 'done';
  return seen || openedForRecovery || read(ON_KEY) === 'off' ? 'done' : 'film';
}

export const useOpening = create<{
  stage: OpeningStage;
  on: boolean;
  setStage: (stage: OpeningStage) => void;
  setOn: (on: boolean) => void;
}>()((set) => ({
  stage: firstStage(window.location.search, import.meta.env.MODE),
  on: read(ON_KEY) !== 'off',
  setStage: (stage) => set({ stage }),
  setOn: (on) => {
    write(ON_KEY, on ? 'on' : 'off');
    set({ on });
  },
}));

/** The game loads its own page again after an update. The player does not need the film twice. */
export function skipOpeningAfterReload(): void {
  if (useOpening.getState().stage === 'done') write(SKIP_ONCE_KEY, '1', () => sessionStorage);
}

/** The film starts before the profile is loaded, so it needs its own copy of this setting. */
export const rememberReducedMotion = (on: boolean): void => write(STILL_KEY, on ? 'on' : 'off');

export const wantsStill = (): boolean =>
  read(STILL_KEY) === 'on' ||
  (typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches);
