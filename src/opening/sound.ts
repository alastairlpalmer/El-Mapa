/**
 * The sound of the opening film. It is made in code from the instruments of the game, in D like
 * the music of Villaluz, so there are no files and no licences.
 * The whole film is one sound buffer: a player who turns the sound on late joins at the right place.
 */
import { BEATS, FLOOD, LEAVE_MS, STOPS, turnBlur, WORD_FLIGHTS } from '@/opening/film';
import { seeded } from '@/sound/random';
import { makeBed, makeDrum, makePluck, makeRoom, makeSmall } from '@/sound/synth';
import { hzOf } from '@/sound/themes';

/** One sound: when it starts (ms, on the clock of the film), its pitch (MIDI) and its loudness. */
export interface FilmNote {
  at: number;
  voice: 'guitar' | 'bass' | 'bell' | 'cajon' | 'palma' | 'page';
  midi: number;
  gain: number;
  side: number;
}

const FILM_MS = BEATS.end + LEAVE_MS;
/** The last notes ring over the first look at the game. */
const TAIL_MS = 1400;
/** Half a beat of the travel music. */
const STEP_MS = 250;

/** The guitar of the journey: a chord for each second. D, G, A, and A again that wants to go home. */
const JOURNEY = [
  [50, 57, 62, 66],
  [55, 59, 62, 67],
  [50, 57, 62, 66],
  [57, 61, 64, 69],
] as const;
const PICK = [0, 2, 3, 2] as const;
/** The bells of the four stops climb. So do the three words. */
const STOP_BELLS = [74, 78, 81, 83] as const;
const WORD_BELLS = [81, 86, 90] as const;
/** The first notes of the Villaluz theme, under the title. */
const THEME = [
  [0, 66],
  [420, 69],
  [1260, 71],
  [1680, 69],
] as const;

export function filmNotes(): FilmNote[] {
  const notes: FilmNote[] = [];
  const add = (at: number, voice: FilmNote['voice'], midi: number, gain: number, side = 0) =>
    notes.push({ at, voice, midi, gain, side });
  const strum = (at: number, chord: readonly number[], gain: number) =>
    chord.forEach((midi, i) => add(at + i * 28, 'guitar', midi, gain, -0.3 + i * 0.12));

  // The globe stops: one deep beat.
  add(2850, 'cajon', 0, 0.8);
  add(2850, 'bass', 38, 0.8);

  // The journey: guitar, hands and the box drum.
  JOURNEY.forEach((chord, bar) => {
    const start = BEATS.follow + bar * PICK.length * STEP_MS;
    PICK.forEach((string, i) =>
      add(
        start + i * STEP_MS,
        'guitar',
        chord[string]!,
        i === 0 ? 0.6 : 0.42,
        i % 2 ? 0.25 : -0.25,
      ),
    );
    add(start, 'bass', chord[0] - 12, 0.6);
    add(start, 'cajon', 0, 0.5);
    add(start + STEP_MS * 2, 'cajon', 0, 0.3);
    add(start + STEP_MS, 'palma', 0, 0.16, 0.4);
    add(start + STEP_MS * 3, 'palma', 0, 0.22, 0.4);
  });
  STOPS.forEach((stop, i) => add(stop.at, 'bell', STOP_BELLS[i]!, 0.4, i === 2 ? -0.5 : 0.4));

  // The words: a string when a word shows, a bell and a beat when it touches the globe.
  WORD_FLIGHTS.forEach((word, i) => {
    add(word.shows, 'guitar', [57, 62, 64][i]!, 0.5, word.x * 0.6);
    add(word.lands, 'bell', WORD_BELLS[i]!, 0.42, word.x * 0.6);
    add(word.lands, 'cajon', 0, 0.45 + i * 0.2);
  });

  // The wave of colour: the big chord, then bells that climb around the world.
  strum(FLOOD.from, [50, 57, 62, 66, 69, 74], 0.62);
  add(FLOOD.from, 'bass', 38, 0.9);
  [74, 78, 81, 86, 90].forEach((midi, i) =>
    add(FLOOD.from + 220 + i * 190, 'bell', midi, 0.2, -0.6 + i * 0.3),
  );

  // The title: paper, and the theme of Villaluz.
  add(BEATS.title, 'page', 0, 0.4);
  add(BEATS.title, 'cajon', 0, 0.6);
  add(BEATS.title, 'bass', 38, 0.7);
  strum(BEATS.title, [50, 57, 62], 0.45);
  for (const [at, midi] of THEME) add(BEATS.title + 150 + at, 'guitar', midi, 0.66, -0.1);
  add(BEATS.title + 450, 'bell', 93, 0.18, 0.1); // The pin.
  add(BEATS.end, 'bass', 38, 0.6);
  strum(BEATS.end, [50, 57, 62, 66, 74], 0.42);
  return notes.sort((a, b) => a.at - b.at);
}

/** How loud the air is at a moment, 0 to 1: the globe that turns, then the flight into it. */
export function windAt(time: number): number {
  if (time >= BEATS.end) return Math.min(1, (time - BEATS.end) / LEAVE_MS);
  return Math.min(1, turnBlur(time) / 12) * Math.min(1, time / 250);
}

const RATE = 44_100;
const LEVEL = 0.34;

/** Makes the sound of the film. The browser does most of it outside the main thread. */
export async function renderFilmSound(): Promise<AudioBuffer> {
  const seconds = (FILM_MS + TAIL_MS) / 1000;
  const audio = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  const rng = seeded(12);
  const toBuffer = (...sides: Float32Array<ArrayBuffer>[]) => {
    const buffer = audio.createBuffer(sides.length, sides[0]!.length, RATE);
    sides.forEach((data, i) => buffer.copyToChannel(data, i));
    return buffer;
  };

  // Dry sound and a small stone room, then a limit, so that the big chord never breaks.
  const out = audio.createDynamicsCompressor();
  out.threshold.value = -14;
  out.ratio.value = 4;
  const master = audio.createGain();
  master.gain.value = LEVEL;
  const room = audio.createConvolver();
  room.normalize = false;
  room.buffer = toBuffer(...makeRoom(RATE, rng));
  const wet = audio.createGain();
  wet.gain.value = 0.35;
  master.connect(out).connect(audio.destination);
  master.connect(room).connect(wet).connect(out);

  const kept = new Map<string, AudioBuffer>();
  const sample = ({ voice, midi }: FilmNote): AudioBuffer => {
    const key = `${voice}.${midi}`;
    let buffer = kept.get(key);
    if (!buffer) {
      buffer = toBuffer(
        voice === 'guitar' || voice === 'bass'
          ? makePluck(voice, hzOf(midi), RATE, rng)
          : voice === 'page'
            ? makeSmall('page', RATE, rng)
            : makeDrum(voice === 'palma' ? 'palma' : 'cajon', RATE, rng),
      );
      kept.set(key, buffer);
    }
    return buffer;
  };

  for (const note of filmNotes()) {
    const at = note.at / 1000;
    const pan = audio.createStereoPanner();
    pan.pan.value = note.side;
    pan.connect(master);
    if (note.voice === 'bell') {
      for (const [ratio, gain, length] of [
        [1, 1, 1.8],
        [2, 0.32, 1],
        [3.01, 0.12, 0.5],
      ] as const) {
        const tone = audio.createOscillator();
        const level = audio.createGain();
        tone.frequency.value = hzOf(note.midi) * ratio;
        level.gain.setValueAtTime(0, at);
        level.gain.linearRampToValueAtTime(note.gain * gain, at + 0.006);
        level.gain.setTargetAtTime(0, at + 0.006, length / 5);
        tone.connect(level).connect(pan);
        tone.start(at);
        tone.stop(at + length * 1.6);
      }
      continue;
    }
    const source = audio.createBufferSource();
    source.buffer = sample(note);
    const level = audio.createGain();
    level.gain.value = note.gain;
    source.connect(level).connect(pan);
    source.start(at);
  }

  // The air: it follows the turn of the globe.
  const wind = audio.createBufferSource();
  wind.buffer = toBuffer(makeBed('pink', RATE, rng));
  wind.loop = true;
  const band = audio.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 1.1;
  const windLevel = audio.createGain();
  const steps = Array.from({ length: Math.ceil(FILM_MS / 50) + 1 }, (_, i) => windAt(i * 50));
  // It ends at nothing, behind the first look at the game.
  windLevel.gain.setValueCurveAtTime(
    new Float32Array([...steps.map((w) => w ** 1.3 * 1.5), 0.6, 0.2, 0]),
    0,
    (FILM_MS + 200) / 1000,
  );
  band.frequency.setValueCurveAtTime(
    new Float32Array(steps.map((w) => 180 + 1100 * w)),
    0,
    FILM_MS / 1000,
  );
  wind.connect(band).connect(windLevel).connect(master);
  wind.start(0);

  // Two low, soft notes under the first and the last part: something waits.
  for (const [midi, from, to, gain] of [
    [38, 0, 3.2, 0.2],
    [45, 0.6, 3.2, 0.12],
    [50, 7, 9.2, 0.12],
    [57, 7.4, 9.2, 0.12],
    [61, 8, 9.2, 0.1],
  ] as const) {
    const tone = audio.createOscillator();
    tone.type = 'triangle';
    tone.frequency.value = hzOf(midi);
    const level = audio.createGain();
    level.gain.setValueAtTime(0, from);
    level.gain.linearRampToValueAtTime(gain, to - 0.2);
    level.gain.setTargetAtTime(0, to - 0.2, 0.12);
    tone.connect(level).connect(master);
    tone.start(from);
    tone.stop(to + 1);
  }
  return audio.startRendering();
}

/** More than this between the picture and the sound: put the sound right. */
const DRIFT_S = 0.18;

/** Plays the sound of the film in step with the picture. */
export class FilmSound {
  private source: AudioBufferSourceNode | null = null;
  private readonly level: GainNode;
  /** The time of the audio clock at the start of the film. */
  private zero = 0;
  private closed = false;

  constructor(
    private readonly audio: AudioContext,
    private readonly buffer: AudioBuffer,
  ) {
    this.level = audio.createGain();
    this.level.connect(audio.destination);
  }

  /** Call it for each picture, with the time of the film in ms. */
  follow(time: number): void {
    if (this.closed || this.audio.state !== 'running') return;
    const film = time / 1000;
    const now = this.audio.currentTime;
    if (this.source && Math.abs(now - this.zero - film) < DRIFT_S) return;
    this.source?.stop();
    this.source = this.audio.createBufferSource();
    this.source.buffer = this.buffer;
    this.source.connect(this.level);
    this.source.start(0, film);
    this.zero = now - film;
    // A soft start, for a player who joins in the middle.
    this.level.gain.cancelScheduledValues(now);
    this.level.gain.setValueAtTime(0, now);
    this.level.gain.linearRampToValueAtTime(1, now + 0.08);
  }

  /** The player skips: the sound goes away fast. At the normal end, the last notes ring. */
  close(skipped: boolean): void {
    if (this.closed) return;
    this.closed = true;
    const now = this.audio.currentTime;
    if (skipped) this.level.gain.setTargetAtTime(0, now, 0.09);
    this.source?.stop(now + (skipped ? 0.6 : (LEAVE_MS + TAIL_MS) / 1000));
    if (this.source) this.source.onended = () => this.level.disconnect();
    else this.level.disconnect();
  }
}
