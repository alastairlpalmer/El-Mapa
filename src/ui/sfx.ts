/**
 * Small game sounds. They are made in code with Web Audio, so there are no files and no licences.
 * Rules: soft, short, always quieter than a voice, and never a buzzer (task-components 1.7).
 */
import { create } from 'zustand';
import { sharedAudio } from '@/sound/context';

export type SoundId =
  'tap' | 'correct' | 'not_yet' | 'restore' | 'paper' | 'coin' | 'complete' | 'level';

/** One note: frequency in Hz, start and length in seconds, loudness from 0 to 1. */
export interface Note {
  hz: number;
  at: number;
  length: number;
  gain: number;
  /** `bell` rings, `pluck` is a guitar string, `soft` is a round low tone. */
  voice: 'bell' | 'pluck' | 'soft';
}

const D4 = 293.66;
const A4 = 440;
const D5 = 587.33;
const FS5 = 739.99;
const A5 = 880;
const D6 = 1174.66;

/** `paper` is noise, so it has no notes. */
export const SCORES: Record<Exclude<SoundId, 'paper'>, readonly Note[]> = {
  tap: [{ hz: D5, at: 0, length: 0.09, gain: 0.16, voice: 'pluck' }],
  correct: [
    { hz: D5, at: 0, length: 0.5, gain: 0.34, voice: 'bell' },
    { hz: A5, at: 0.09, length: 0.7, gain: 0.3, voice: 'bell' },
  ],
  not_yet: [{ hz: 196, at: 0, length: 0.3, gain: 0.36, voice: 'soft' }],
  restore: [
    { hz: D5, at: 0.35, length: 0.9, gain: 0.26, voice: 'bell' },
    { hz: FS5, at: 0.5, length: 0.9, gain: 0.26, voice: 'bell' },
    { hz: A5, at: 0.65, length: 1, gain: 0.26, voice: 'bell' },
    { hz: D6, at: 0.95, length: 1.6, gain: 0.3, voice: 'bell' },
  ],
  coin: [
    { hz: 1568, at: 0, length: 0.18, gain: 0.16, voice: 'bell' },
    { hz: 2093, at: 0.05, length: 0.3, gain: 0.14, voice: 'bell' },
  ],
  // A short guitar figure in D: the end of a quest.
  complete: [
    { hz: D4, at: 0, length: 1.6, gain: 0.4, voice: 'pluck' },
    { hz: A4, at: 0.14, length: 1.5, gain: 0.36, voice: 'pluck' },
    { hz: D5, at: 0.28, length: 1.5, gain: 0.36, voice: 'pluck' },
    { hz: FS5, at: 0.42, length: 1.6, gain: 0.38, voice: 'pluck' },
    { hz: A4, at: 0.7, length: 1.4, gain: 0.3, voice: 'pluck' },
    { hz: A5, at: 0.84, length: 2, gain: 0.38, voice: 'pluck' },
  ],
  // Three bells up: a new level.
  level: [
    { hz: A4, at: 0, length: 0.8, gain: 0.26, voice: 'bell' },
    { hz: D5, at: 0.14, length: 0.9, gain: 0.28, voice: 'bell' },
    { hz: A5, at: 0.3, length: 1.6, gain: 0.3, voice: 'bell' },
  ],
};

/** All effects together. A voice plays at 1. */
const MASTER = 0.3;

const STORE_KEY = 'el-mapa.sounds';

function readOn(): boolean {
  try {
    return localStorage.getItem(STORE_KEY) !== 'off';
  } catch {
    return true;
  }
}

interface SoundState {
  on: boolean;
  setOn: (on: boolean) => void;
}

/** The "Game sounds" switch. It is kept on this device only, like the volume of the device. */
export const useSoundStore = create<SoundState>()((set) => ({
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

let output: AudioNode | null = null;

function ready(): { audio: AudioContext; out: AudioNode } | null {
  const audio = sharedAudio();
  if (!audio) return null;
  if (output?.context !== audio) {
    const master = audio.createGain();
    master.gain.value = MASTER;
    master.connect(audio.destination);
    output = master;
  }
  return { audio, out: output };
}

/** The parts of one tone: how high above the note, how loud, how long. */
const PARTS: Record<Note['voice'], readonly [ratio: number, gain: number, length: number][]> = {
  bell: [
    [1, 1, 1],
    [2, 0.32, 0.6],
    [3.01, 0.12, 0.35],
  ],
  pluck: [
    [1, 1, 1],
    [2, 0.45, 0.5],
    [3, 0.22, 0.3],
    [4, 0.1, 0.2],
  ],
  soft: [
    [1, 1, 1],
    [1.5, 0.25, 0.8],
  ],
};

function playNote(audio: AudioContext, out: AudioNode, note: Note): void {
  const start = audio.currentTime + 0.01 + note.at;
  for (const [ratio, gain, length] of PARTS[note.voice]) {
    const tone = audio.createOscillator();
    const level = audio.createGain();
    const end = start + note.length * length;
    tone.frequency.value = note.hz * ratio;
    level.gain.setValueAtTime(0.0001, start);
    level.gain.exponentialRampToValueAtTime(
      note.gain * gain,
      start + (note.voice === 'soft' ? 0.04 : 0.006),
    );
    level.gain.exponentialRampToValueAtTime(0.0001, end);
    tone.connect(level).connect(out);
    tone.start(start);
    tone.stop(end + 0.02);
  }
}

/** Paper that opens: two short, soft strokes of filtered noise. */
function playPaper(audio: AudioContext, out: AudioNode): void {
  const length = 0.42;
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * length), audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    const t = i / data.length;
    const strokes = Math.max(Math.sin(t * Math.PI * 2.2), 0) ** 2 + 0.6 * Math.max(t - 0.6, 0);
    data[i] = (Math.random() * 2 - 1) * strokes * (1 - t);
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2600;
  filter.Q.value = 0.7;
  const level = audio.createGain();
  level.gain.value = 0.5;
  source.connect(filter).connect(level).connect(out);
  source.start();
}

/** Steps of a pentatonic scale, in semitones: answers in a row climb it, and it always fits. */
const CLIMB = [0, 2, 4, 7, 9, 12] as const;

/** How much higher the sound of the n-th right answer in a row is. The first two are the same. */
export function climbRatio(run: number): number {
  const step = CLIMB[Math.min(Math.max(run - 2, 0), CLIMB.length - 1)] ?? 0;
  return 2 ** (step / 12);
}

/** `run`: right answers in a row. Each one sounds a little higher. */
export function playSound(id: SoundId, run = 0): void {
  if (!useSoundStore.getState().on) return;
  const engine = ready();
  if (!engine) return;
  if (id === 'paper') playPaper(engine.audio, engine.out);
  else {
    const ratio = climbRatio(run);
    for (const note of SCORES[id])
      playNote(engine.audio, engine.out, { ...note, hz: note.hz * ratio });
  }
}
