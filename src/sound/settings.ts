/** The volume of the music and of the places. Kept on this device only, like "Game sounds". */
import { create } from 'zustand';

export const VOLUMES = ['off', 'soft', 'normal'] as const;
export type Volume = (typeof VOLUMES)[number];

/** Soft is a little less than half as loud as Normal. */
export const VOLUME_GAIN: Record<Volume, number> = { off: 0, soft: 0.56, normal: 1 };

const KEYS = { music: 'el-mapa.music', places: 'el-mapa.places' } as const;
type Part = keyof typeof KEYS;

export function readVolume(part: Part): Volume {
  try {
    const saved = VOLUMES.find((v) => v === localStorage.getItem(KEYS[part]));
    if (saved) return saved;
    // A player who switched the sounds off before this setting existed wants a silent game.
    if (localStorage.getItem('el-mapa.sounds') === 'off') return 'off';
  } catch {
    // Private mode: use the defaults.
  }
  return part === 'music' ? 'soft' : 'normal';
}

function save(part: Part, volume: Volume): void {
  try {
    localStorage.setItem(KEYS[part], volume);
  } catch {
    // Private mode: the choice works until the page closes.
  }
}

interface VolumeState {
  music: Volume;
  places: Volume;
  setMusic: (volume: Volume) => void;
  setPlaces: (volume: Volume) => void;
}

export const useVolumeStore = create<VolumeState>()((set) => ({
  music: readVolume('music'),
  places: readVolume('places'),
  setMusic: (music) => {
    save('music', music);
    set({ music });
  },
  setPlaces: (places) => {
    save('places', places);
    set({ places });
  },
}));
