import { create } from 'zustand';

/** The speed clock on screen: on or off. Kept on this device. */
const STORE_KEY = 'el-mapa.speed-clock';

function readOn(): boolean {
  try {
    return localStorage.getItem(STORE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export const useClockStore = create<{ on: boolean; setOn: (on: boolean) => void }>()((set) => ({
  on: readOn(),
  setOn: (on) => {
    try {
      localStorage.setItem(STORE_KEY, on ? 'on' : 'off');
    } catch {
      // Private mode: the switch works until the page closes.
    }
    set({ on });
  },
}));
