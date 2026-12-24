/** The music: one small theme for each region, and the function that writes the next phrase. */
import type { Layers } from '@/sound/mix';
import type { ThemeId } from '@/sound/places';
import { between, type Rng } from '@/sound/random';

/** Beat from the start of the phrase, step of the scale (0 = home note, 7 = one octave up), beats. */
type Step = readonly [beat: number, step: number, length: number];

interface Phrase {
  /** One chord for each bar, as a step of the scale. */
  chords: readonly number[];
  melody: readonly Step[];
}

export interface Theme {
  /** The home note of the melody (MIDI: 60 = middle C). */
  home: number;
  /** Semitones above the home note. */
  scale: readonly number[];
  beats: 3 | 4;
  /** Beats in a minute. */
  tempo: number;
  phrases: readonly Phrase[];
  /** Seconds of silence after each phrase. */
  rest: readonly [number, number];
  /** Every instrument plays, at each colour level. */
  fullBand?: boolean;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];

const VILLALUZ: readonly Phrase[] = [
  {
    chords: [0, 3, 4, 0],
    melody: [
      [0, 2, 1],
      [1, 4, 2],
      [3, 5, 1.5],
      [4.5, 4, 0.5],
      [5, 3, 1],
      [6, 1, 1],
      [7, 2, 1],
      [8, 1, 1],
      [9, 0, 3],
    ],
  },
  {
    chords: [5, 3, 0, 4],
    melody: [
      [0, 4, 1],
      [1, 5, 1],
      [2, 7, 1],
      [3, 5, 2],
      [5, 4, 1],
      [6, 2, 2],
      [8, 4, 1],
      [9, 1, 3],
    ],
  },
];

export const THEMES: Readonly<Record<ThemeId, Theme>> = {
  // D major, a slow waltz. The effects of the game are in D too.
  villaluz: {
    home: 62,
    scale: MAJOR,
    beats: 3,
    tempo: 72,
    phrases: VILLALUZ,
    rest: [13, 26],
  },
  // G mixolydian, a walk in the north.
  camino: {
    home: 67,
    scale: [0, 2, 4, 5, 7, 9, 10],
    beats: 4,
    tempo: 80,
    rest: [13, 26],
    phrases: [
      {
        chords: [0, 6, 3, 0],
        melody: [
          [0, 0, 1],
          [1, 2, 1],
          [2, 4, 2],
          [4, 3, 1],
          [5, 1, 1],
          [6, -1, 2],
          [8, 0, 1],
          [9, 3, 1.5],
          [10.5, 2, 0.5],
          [11, 1, 1],
          [12, 0, 3],
        ],
      },
      {
        chords: [3, 0, 6, 0],
        melody: [
          [0, 5, 1.5],
          [1.5, 4, 0.5],
          [2, 3, 2],
          [4, 4, 1],
          [5, 2, 2],
          [8, 3, 1],
          [9, 1, 1],
          [10, -1, 1],
          [11, 1, 1],
          [12, 0, 3],
        ],
      },
    ],
  },
  // A phrygian with a major third: the old sound of al-Andalus.
  toledo: {
    home: 69,
    scale: [0, 1, 4, 5, 7, 8, 10],
    beats: 4,
    tempo: 63,
    rest: [14, 28],
    phrases: [
      {
        chords: [0, 3, 1, 0],
        melody: [
          [0, 4, 1.5],
          [1.5, 5, 0.5],
          [2, 4, 2],
          [4, 3, 1],
          [5, 5, 1],
          [6, 4, 0.5],
          [6.5, 3, 1.5],
          [8, 3, 1],
          [9, 2, 0.5],
          [9.5, 1, 2],
          [12, 0, 3.5],
        ],
      },
      {
        chords: [6, 1, 0, 0],
        melody: [
          [0, 1, 1],
          [1, 3, 1],
          [2, 1, 1],
          [3, -1, 1],
          [4, 1, 1.5],
          [5.5, 2, 0.5],
          [6, 3, 2],
          [8, 2, 1],
          [9, 1, 0.5],
          [9.5, 0, 0.5],
          [10, -1, 1],
          [12, 0, 3.5],
        ],
      },
    ],
  },
  // E minor. The melody has five notes only, like the music of the Andes.
  americas: {
    home: 64,
    scale: [0, 2, 3, 5, 7, 8, 10],
    beats: 4,
    tempo: 68,
    rest: [14, 28],
    phrases: [
      {
        chords: [0, 2, 6, 0],
        melody: [
          [0, 4, 1],
          [1, 6, 1],
          [2, 4, 2],
          [4, 3, 0.5],
          [4.5, 4, 0.5],
          [5, 2, 3],
          [8, 3, 1],
          [9, 2, 1],
          [10, -1, 2],
          [12, 0, 3.5],
        ],
      },
      {
        chords: [5, 2, 6, 0],
        melody: [
          [0, 0, 1],
          [1, 2, 1],
          [2, 4, 2],
          [4, 4, 1.5],
          [5.5, 3, 0.5],
          [6, 2, 2],
          [8, 3, 2],
          [10, -1, 2],
          [12, 0, 3],
        ],
      },
    ],
  },
  // D dorian, like the vihuela books of the 1500s.
  libros: {
    home: 62,
    scale: [0, 2, 3, 5, 7, 9, 10],
    beats: 3,
    tempo: 66,
    rest: [15, 30],
    phrases: [
      {
        chords: [0, 6, 3, 0],
        melody: [
          [0, 4, 1.5],
          [1.5, 3, 0.5],
          [2, 2, 1],
          [3, 1, 2],
          [5, 3, 1],
          [6, 5, 1],
          [7, 4, 0.5],
          [7.5, 3, 1.5],
          [9, 4, 3],
        ],
      },
      {
        chords: [3, 0, 4, 0],
        melody: [
          [0, 3, 1],
          [1, 5, 1],
          [2, 4, 1],
          [3, 2, 2],
          [5, 0, 1],
          [6, 1, 1],
          [7, -1, 1],
          [8, 1, 1],
          [9, 0, 3],
        ],
      },
    ],
  },
  // C major with warm chords: a radio, late in the evening.
  madrid: {
    home: 60,
    scale: MAJOR,
    beats: 4,
    tempo: 84,
    rest: [13, 26],
    phrases: [
      {
        chords: [0, 5, 3, 4],
        melody: [
          [0, 4, 1.5],
          [1.5, 6, 0.5],
          [2, 4, 2],
          [4, 2, 1],
          [5, 4, 1],
          [6, 2, 2],
          [8, 5, 1.5],
          [9.5, 4, 0.5],
          [10, 2, 2],
          [12, 1, 3],
        ],
      },
      {
        chords: [3, 4, 0, 0],
        melody: [
          [0, 2, 1],
          [1, 5, 1],
          [2, 7, 1],
          [3, 5, 1],
          [4, 4, 2],
          [6, 1, 2],
          [8, 2, 3],
          [12, 4, 1],
          [13, 2, 2],
        ],
      },
    ],
  },
  // The theme of the village again, but now it dances, and everybody plays.
  fiesta: {
    home: 62,
    scale: MAJOR,
    beats: 3,
    tempo: 116,
    phrases: VILLALUZ,
    rest: [4, 9],
    fullBand: true,
  },
};

export type Part = 'guitar' | 'second' | 'bass' | 'pad' | 'palma' | 'cajon';

export interface MusicNote {
  /** Seconds from the start of the phrase. */
  at: number;
  part: Part;
  /** MIDI note. 0 for a drum. */
  midi: number;
  /** Seconds. */
  length: number;
  /** 0 to 1. */
  gain: number;
}

export interface Music {
  notes: MusicNote[];
  /** Seconds until the last bar ends. */
  length: number;
  /** Seconds of silence after it. */
  rest: number;
}

export function pitchOf(theme: Theme, step: number): number {
  const size = theme.scale.length;
  const octave = Math.floor(step / size);
  return theme.home + 12 * octave + (theme.scale[step - octave * size] ?? 0);
}

export const hzOf = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Puts a chord note in the octave that starts at `low`. */
function fold(midi: number, low: number): number {
  return low + ((((midi - low) % 12) + 12) % 12);
}

const GUITAR_LOW = 45;
const SECOND_LOW = 57;
const BASS_LOW = 38;

/**
 * Writes one phrase. Two turns are never the same: which phrases, which notes stay
 * out, and small differences in time and loudness, like a person who plays.
 */
export function writeMusic(theme: Theme, layers: Layers, rng: Rng): Music {
  const beat = 60 / theme.tempo;
  const notes: MusicNote[] = [];
  const add = (part: Part, at: number, midi: number, length: number, gain: number) => {
    const human = part === 'pad' ? 0 : between(rng, 0, 0.018);
    notes.push({
      part,
      at: at * beat + human,
      midi,
      length: length * beat,
      gain: gain * between(rng, 0.86, 1),
    });
  };

  // The theme alone, or the other phrase first. So it always ends at home.
  const answer = rng() < 0.55 ? theme.phrases.slice(0, 1) : [...theme.phrases].reverse();

  let start = 0;
  answer.forEach((phrase, index) => {
    const last = index === answer.length - 1;
    for (const [at, step, length] of phrase.melody) {
      // Now and then a short note stays out.
      if (length <= 1 && at % theme.beats !== 0 && rng() < 0.12) continue;
      add('guitar', start + at, pitchOf(theme, step), length, at % theme.beats === 0 ? 0.95 : 0.78);
    }
    phrase.chords.forEach((chord, bar) => {
      const at = start + bar * theme.beats;
      const tones = [0, 2, 4].map((n) => pitchOf(theme, chord + n));
      const [root = theme.home, third = root, fifth = root] = tones;
      const ending = last && bar === phrase.chords.length - 1;
      // The thumb of the first guitar.
      add('guitar', at, fold(root, GUITAR_LOW), theme.beats, 0.6);
      if (!layers.second && rng() < 0.7)
        add('guitar', at + theme.beats - 1, fold(fifth, GUITAR_LOW + 5), 1, 0.36);
      if (layers.bass) {
        add('bass', at, fold(root, BASS_LOW), theme.beats - 0.5, 0.9);
        if (!ending && rng() < 0.4)
          add('bass', at + theme.beats - 1, fold(fifth, BASS_LOW), 1, 0.6);
      }
      if (layers.second) {
        for (const tone of [root, third, fifth])
          add('pad', at, fold(tone, SECOND_LOW), theme.beats, 0.8);
        const arpeggio = [root, third, fifth, third];
        for (let n = 1; n < theme.beats * 2 - (ending ? 3 : 0); n += 1)
          if (rng() < 0.75)
            add('second', at + n / 2, fold(arpeggio[n % 4] ?? root, SECOND_LOW), 1, 0.42);
      }
      if (layers.percussion && !ending) {
        add('cajon', at, 0, 1, 0.8);
        for (let n = 1; n < theme.beats; n += theme.beats === 4 ? 2 : 1)
          if (rng() < 0.85) add('palma', at + n, 0, 1, n === 1 ? 0.8 : 0.6);
      }
    });
    start += phrase.chords.length * theme.beats;
  });

  notes.sort((a, b) => a.at - b.at);
  return { notes, length: start * beat, rest: between(rng, ...theme.rest) };
}
