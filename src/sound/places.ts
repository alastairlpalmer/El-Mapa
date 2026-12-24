/** Which sounds each place has. Data and small pure functions: engine.ts plays them. */
import type { BedSound, SmallSound } from '@/sound/synth';

/** A sound that never stops. It gets louder and softer slowly, at no fixed time. */
export interface Bed {
  sound: BedSound;
  filter: 'lowpass' | 'bandpass' | 'highpass';
  hz: number;
  q: number;
  level: number;
  /** The softest moment, as a part of `level`. */
  low: number;
  /** Seconds from one change to the next. */
  every: readonly [number, number];
  /** How far the tone moves with the loudness: 1.6 = up to 1.6 times higher. Default 1. */
  open?: number;
}

/** A small sound that comes now and then. */
export interface Now {
  sound: SmallSound;
  every: readonly [number, number];
  level: number;
  /** A clock: always the same time, the same tone, the same side. */
  steady?: boolean;
}

export interface Place {
  beds: readonly Bed[];
  now: readonly Now[];
}

// ---- The parts that places share -------------------------------------------

const wind = (level: number, hz = 420): Bed => ({
  sound: 'pink',
  filter: 'bandpass',
  hz,
  q: 0.8,
  level,
  low: 0.25,
  every: [2.5, 6],
  open: 1.7,
});
const leaves = (level: number): Bed => ({
  sound: 'pink',
  filter: 'bandpass',
  hz: 2300,
  q: 0.6,
  level,
  low: 0.15,
  every: [2, 5],
  open: 1.2,
});
/** The air of a room: you hear it only when it stops. */
const room = (level: number, hz = 320): Bed => ({
  sound: 'pink',
  filter: 'bandpass',
  hz,
  q: 0.5,
  level,
  low: 0.75,
  every: [4, 9],
});
const flow = (level: number, hz: number, low = 0.7): Bed => ({
  sound: 'water',
  filter: 'lowpass',
  hz,
  q: 0.4,
  level,
  low,
  every: [2, 5],
  open: 1.15,
});
const people = (level: number, hz = 900): Bed => ({
  sound: 'murmur',
  filter: 'lowpass',
  hz,
  q: 0.4,
  level,
  low: 0.5,
  every: [3, 7],
});
const small = (sound: SmallSound, from: number, to: number, level: number): Now => ({
  sound,
  every: [from, to],
  level,
});

export const PLACES = {
  plaza: {
    beds: [flow(0.1, 2600), wind(0.05), people(0.022, 700)],
    now: [
      small('songbird', 5, 16, 0.05),
      small('sparrow', 4, 13, 0.035),
      small('drip', 2, 8, 0.03),
    ],
  },
  dusk: {
    beds: [wind(0.12), leaves(0.018), flow(0.02, 1100)],
    now: [
      small('cricket', 1.6, 6, 0.02),
      small('songbird', 14, 32, 0.03),
      small('bell', 40, 90, 0.05),
    ],
  },
  hearth: {
    beds: [room(0.1), wind(0.03, 300)],
    now: [small('crackle', 0.5, 3.6, 0.075), small('crackle', 3, 11, 0.12)],
  },
  kitchen: {
    beds: [room(0.09), people(0.01, 500)],
    now: [
      { sound: 'tick', every: [1.25, 1.25], level: 0.065, steady: true },
      small('clink', 8, 24, 0.022),
      small('sparrow', 9, 25, 0.014),
    ],
  },
  bakery: {
    beds: [room(0.13, 420), people(0.018, 600)],
    now: [
      small('crackle', 0.8, 4, 0.06),
      small('clink', 7, 20, 0.02),
      small('doorbell', 25, 60, 0.026),
    ],
  },
  market: {
    beds: [people(0.12, 1300), wind(0.03)],
    now: [
      small('clink', 3, 11, 0.028),
      small('sparrow', 6, 18, 0.03),
      small('doorbell', 25, 70, 0.014),
    ],
  },
  town: {
    beds: [people(0.045, 800), wind(0.09), leaves(0.012)],
    now: [
      small('sparrow', 4, 13, 0.035),
      small('songbird', 9, 24, 0.03),
      small('bell', 35, 80, 0.05),
    ],
  },
  tower: {
    beds: [wind(0.09, 360), room(0.06)],
    now: [
      { sound: 'tick', every: [2, 2], level: 0.08, steady: true },
      small('sparrow', 9, 24, 0.022),
    ],
  },
  fiesta: {
    beds: [people(0.085, 1100), wind(0.02)],
    now: [small('cricket', 1.5, 6, 0.015), small('clink', 4, 12, 0.026)],
  },
  hills: {
    beds: [wind(0.12), leaves(0.028), flow(0.05, 1900)],
    now: [
      small('songbird', 5, 15, 0.05),
      small('sparrow', 7, 20, 0.028),
      small('cowbell', 14, 40, 0.022),
    ],
  },
  plain: {
    beds: [wind(0.15, 380), leaves(0.035)],
    now: [small('songbird', 9, 25, 0.035), small('cricket', 2, 8, 0.014)],
  },
  mist: {
    beds: [wind(0.15, 340), room(0.05)],
    now: [small('crackle', 0.7, 4, 0.08), small('cowbell', 16, 45, 0.018)],
  },
  toledo: {
    beds: [wind(0.12, 460), flow(0.04, 900), people(0.018, 600)],
    now: [small('sparrow', 4, 14, 0.03), small('drip', 5, 16, 0.024), small('bell', 40, 95, 0.04)],
  },
  river: {
    beds: [flow(0.12, 1900), room(0.06), wind(0.03)],
    now: [small('songbird', 9, 24, 0.035), small('drip', 1.5, 6, 0.04)],
  },
  lake: {
    beds: [flow(0.105, 1300, 0.15), wind(0.055), leaves(0.01)],
    now: [small('drip', 1.5, 7, 0.035), small('songbird', 10, 28, 0.028)],
  },
  garden: {
    beds: [wind(0.07), leaves(0.024), flow(0.04, 1700)],
    now: [small('songbird', 5, 16, 0.042), small('drip', 4, 12, 0.02)],
  },
  mountains: {
    beds: [wind(0.17, 480), wind(0.05, 900)],
    now: [small('cowbell', 14, 40, 0.018), small('songbird', 20, 45, 0.018)],
  },
  library: {
    beds: [room(0.07)],
    now: [small('page', 7, 22, 0.03), small('tick', 11, 30, 0.012)],
  },
  studio: {
    beds: [room(0.075, 260), people(0.008, 400)],
    now: [small('page', 14, 40, 0.018), small('clink', 25, 60, 0.01)],
  },
  night: {
    beds: [wind(0.09, 330), leaves(0.01)],
    now: [small('cricket', 0.8, 2.6, 0.022), small('cricket', 1.4, 5, 0.013)],
  },
} as const satisfies Record<string, Place>;

export type PlaceId = keyof typeof PLACES;

/** The place of each scene. The scene ids come from src/scenes/defs. */
export const SCENE_PLACES: Readonly<Record<string, PlaceId>> = {
  'casa.outside': 'dusk',
  'casa.hall': 'hearth',
  'carmen.casa': 'kitchen',
  'plaza.main': 'plaza',
  'panaderia.main': 'bakery',
  'mercado.main': 'market',
  'reloj.torre': 'tower',
  'fiesta.plaza': 'fiesta',
  'camino.albergue': 'hills',
  'camino.pamplona': 'town',
  'camino.meseta': 'plain',
  'camino.leon': 'town',
  'camino.astorga': 'town',
  'camino.cebreiro': 'mist',
  'camino.santiago': 'town',
  'toledo.puerta': 'toledo',
  'toledo.calle': 'toledo',
  'toledo.escuela': 'library',
  'toledo.zocodover': 'market',
  'toledo.juderia': 'garden',
  'toledo.molino': 'river',
  'americas.lago': 'lake',
  'americas.mercado': 'market',
  'americas.casa': 'garden',
  'americas.calzada': 'lake',
  'americas.andes': 'mountains',
  'americas.colegio': 'library',
  'libro.biblioteca': 'library',
  'libro.mancha': 'plain',
  'libro.tormes': 'river',
  'libro.poesia': 'garden',
  'libro.palacio': 'hearth',
  'hoy.emisora': 'studio',
  'hoy.estudio': 'studio',
  'hoy.archivo': 'library',
  'cadiz.muelle': 'lake',
  'cadiz.cafe': 'market',
  'cadiz.imprenta': 'library',
  'cadiz.torre': 'tower',
  'cadiz.oficina': 'hearth',
  'cadiz.san-felipe': 'town',
  'cadiz.plaza': 'fiesta',
};

/** A new scene with no line above gets the usual sound of its region. */
const REGION_PLACES: Readonly<Record<string, PlaceId>> = {
  casa: 'hearth',
  camino: 'hills',
  toledo: 'toledo',
  americas: 'lake',
  libro: 'library',
  hoy: 'studio',
  cadiz: 'town',
};

const own = <T>(table: Readonly<Record<string, T>>, key: string): T | undefined =>
  Object.hasOwn(table, key) ? table[key] : undefined;

const regionOf = (sceneId: string): string => sceneId.split('.')[0] ?? '';

export function placeOf(sceneId: string, night = false): PlaceId {
  if (night) return 'night';
  return own(SCENE_PLACES, sceneId) ?? own(REGION_PLACES, regionOf(sceneId)) ?? 'plaza';
}

export type ThemeId =
  'villaluz' | 'camino' | 'toledo' | 'americas' | 'libros' | 'madrid' | 'fiesta';

const REGION_THEMES: Readonly<Record<string, ThemeId>> = {
  camino: 'camino',
  toledo: 'toledo',
  americas: 'americas',
  libro: 'libros',
  hoy: 'madrid',
  fiesta: 'fiesta',
};

/** The music of a scene. La Casa and the village share one theme: it is the theme of the game. */
export function themeOf(sceneId: string | null): ThemeId {
  return (sceneId && own(REGION_THEMES, regionOf(sceneId))) || 'villaluz';
}
