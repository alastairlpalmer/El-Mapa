/** How loud the music and the places are, moment by moment. Pure functions. */
import { VOLUME_GAIN, type Volume } from '@/sound/settings';

/** home = no quest. story = a quest, between the tasks. task = the player thinks. */
export type Moment = 'home' | 'story' | 'task';

export interface MixState {
  music: Volume;
  places: Volume;
  moment: Moment;
  /** A Spanish voice plays. */
  voice: boolean;
  /** The microphone is open. */
  listening: boolean;
}

export interface Mix {
  music: number;
  places: number;
}

const MOMENT: Record<Moment, Mix> = {
  home: { music: 1, places: 1 },
  story: { music: 0.75, places: 1 },
  task: { music: 0.5, places: 0.7 },
};
/** Under a voice: about 14 dB down. */
const UNDER_VOICE = 0.2;

export function mixFor(state: MixState): Mix {
  if (state.listening) return { music: 0, places: 0 };
  const duck = state.voice ? UNDER_VOICE : 1;
  const moment = MOMENT[state.moment];
  return {
    music: VOLUME_GAIN[state.music] * moment.music * duck,
    places: VOLUME_GAIN[state.places] * moment.places * duck,
  };
}

/** Seconds: wait, then move with this time constant. */
export interface Glide {
  wait: number;
  tau: number;
}

/** Down at once, back up slowly. The wait stops the sound from "pumping" between two lines. */
export function glideFor(from: number, to: number): Glide {
  if (to === 0) return { wait: 0, tau: 0.02 };
  if (to < from) return { wait: 0, tau: 0.07 };
  return { wait: 0.7, tau: 1.1 };
}

/** The instruments, in the order that they join. */
export interface Layers {
  bass: boolean;
  /** The pad and the second guitar. */
  second: boolean;
  percussion: boolean;
}

/** More colour in the village = more instruments. */
export function layersFor(colour: number, fullBand = false): Layers {
  return {
    bass: fullBand || colour >= 0.2,
    second: fullBand || colour >= 0.45,
    percussion: fullBand || colour >= 0.75,
  };
}
