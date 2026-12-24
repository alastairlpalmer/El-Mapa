/**
 * Plays the places and the music. It works with any audio context, so a test can
 * record it without speakers. `tick` must run at least once each LOOK_AHEAD seconds.
 *
 * Sounds are made one time and kept. A place needs 2 to 3 beds, and small sounds and
 * notes are short: about 30 live nodes, also on a phone.
 */
import { glideFor, type Layers, type Mix } from '@/sound/mix';
import { PLACES, type Bed, type Now, type PlaceId, type ThemeId } from '@/sound/places';
import { between, type Rng } from '@/sound/random';
import {
  makeBed,
  makeDrum,
  makePluck,
  makeRoom,
  makeSmall,
  type BedSound,
  type SmallSound,
} from '@/sound/synth';
import { hzOf, THEMES, writeMusic, type MusicNote, type Part } from '@/sound/themes';

/** Seconds that are planned ahead. A slow frame or a scene that loads never makes a gap. */
export const LOOK_AHEAD = 2.5;
const PLACE_FADE = 2.4;
const MUSIC_FADE = 3;
/** Different versions of each small sound. */
const VARIANTS = 5;
const RATE = 32000;
const MURMUR_RATE = 12000;

/** The level of all places and all music: far below a voice. Measure with scripts/sound/measure.mjs. */
const PLACES_LEVEL = 0.8;
const MUSIC_LEVEL = 0.11;
const PART_LEVEL: Record<Part, number> = {
  guitar: 1,
  second: 0.6,
  bass: 0.75,
  pad: 0.07,
  palma: 0.16,
  cajon: 0.42,
};
const PART_SIDE: Record<Part, number> = {
  guitar: -0.12,
  second: 0.4,
  bass: 0,
  pad: 0,
  palma: 0.25,
  cajon: -0.2,
};

/** A gain that knows its own value at each moment. (Not every browser can stop a ramp and hold.) */
class Fader {
  readonly node: GainNode;
  private from = 0;
  private to = 0;
  private start = 0;
  private tau = 1;

  constructor(private readonly audio: BaseAudioContext) {
    this.node = audio.createGain();
    this.node.gain.value = 0;
  }

  valueAt(time: number): number {
    if (time <= this.start) return this.from;
    return this.to + (this.from - this.to) * Math.exp(-(time - this.start) / this.tau);
  }

  glide(to: number, tau: number, wait = 0): void {
    const now = this.audio.currentTime;
    const value = this.valueAt(now);
    this.from = value;
    this.to = to;
    this.start = now + wait;
    this.tau = tau;
    const { gain } = this.node;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(value, now);
    gain.setTargetAtTime(to, this.start, tau);
    // A glide never arrives. Eight times `tau` is 70 dB down: then it is the real value.
    gain.setValueAtTime(to, this.start + tau * 8);
  }

  get target(): number {
    return this.to;
  }
}

/** The sounds that are made and kept. */
class Shelf {
  private readonly buffers = new Map<string, AudioBuffer>();

  constructor(
    private readonly audio: BaseAudioContext,
    private readonly rng: Rng,
  ) {}

  private get(
    key: string,
    rate: number,
    make: (rate: number) => Float32Array<ArrayBuffer>,
  ): AudioBuffer {
    let buffer = this.buffers.get(key);
    if (!buffer) {
      const data = make(rate);
      buffer = this.audio.createBuffer(1, data.length, rate);
      buffer.copyToChannel(data, 0);
      this.buffers.set(key, buffer);
    }
    return buffer;
  }

  bed(sound: BedSound): AudioBuffer {
    const rate = sound === 'murmur' ? MURMUR_RATE : RATE;
    return this.get(sound, rate, (r) => makeBed(sound, r, this.rng));
  }

  small(sound: SmallSound, variant: number): AudioBuffer {
    return this.get(`${sound}.${variant}`, RATE, (r) => makeSmall(sound, r, this.rng));
  }

  note(note: MusicNote): AudioBuffer {
    const { part, midi } = note;
    if (part === 'palma' || part === 'cajon')
      return this.get(part, RATE, (r) => makeDrum(part, r, this.rng));
    const pluck = part === 'bass' ? 'bass' : 'guitar';
    return this.get(`${pluck}.${midi}`, RATE, (r) => makePluck(pluck, hzOf(midi), r, this.rng));
  }
}

/** One player that fades in, and later fades out and removes every node that it made. */
abstract class Player {
  protected readonly fader: Fader;
  private readonly live = new Map<AudioScheduledSourceNode, AudioNode[]>();
  private readonly fixed: AudioNode[] = [];
  /** The time when this player is silent and can go. */
  private endsAt = Infinity;

  constructor(
    protected readonly audio: BaseAudioContext,
    protected readonly shelf: Shelf,
    protected readonly rng: Rng,
    out: AudioNode,
    fade: number,
  ) {
    this.fader = new Fader(audio);
    this.fader.node.connect(out);
    this.fader.glide(1, fade / 4);
    this.keep(this.fader.node);
  }

  protected keep<T extends AudioNode>(node: T): T {
    this.fixed.push(node);
    return node;
  }

  /** Remembers a source with its own chain, and drops both when it ends. */
  protected track(source: AudioScheduledSourceNode, chain: AudioNode[]): void {
    this.live.set(source, chain);
    source.onended = () => {
      this.live.delete(source);
      for (const node of [source, ...chain]) node.disconnect();
    };
  }

  /** Plays one kept sound. */
  protected play(buffer: AudioBuffer, at: number, gain: number, side: number, speed = 1): GainNode {
    const source = this.audio.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    const level = this.audio.createGain();
    level.gain.value = gain;
    const pan = this.audio.createStereoPanner();
    pan.pan.value = side;
    source.connect(level).connect(pan).connect(this.fader.node);
    source.start(at);
    this.track(source, [level, pan]);
    return level;
  }

  leave(fade: number): void {
    if (this.endsAt !== Infinity) return;
    this.fader.glide(0, fade / 8);
    this.endsAt = this.audio.currentTime + fade;
  }

  get leaving(): boolean {
    return this.endsAt !== Infinity;
  }

  /** True when it is over and cleaned. */
  finish(): boolean {
    if (this.audio.currentTime < this.endsAt) return false;
    this.drop();
    return true;
  }

  drop(): void {
    for (const [source, chain] of this.live) {
      source.onended = null;
      source.stop();
      for (const node of [source, ...chain]) node.disconnect();
    }
    this.live.clear();
    for (const node of this.fixed) node.disconnect();
  }

  get size(): number {
    return this.live.size;
  }

  abstract plan(until: number): void;
}

class PlacePlayer extends Player {
  private readonly beds: { bed: Bed; gain: AudioParam; hz: AudioParam; next: number }[] = [];
  private readonly waiting: Bed[];
  private readonly nows: { now: Now; next: number; last: number }[] = [];

  constructor(audio: BaseAudioContext, shelf: Shelf, rng: Rng, out: AudioNode, id: PlaceId) {
    super(audio, shelf, rng, out, PLACE_FADE);
    const t = audio.currentTime;
    this.waiting = [...PLACES[id].beds];
    for (const now of PLACES[id].now) {
      // The first one comes early, so the player hears where they are.
      const next = t + 1 + between(rng, 0, Math.min(now.every[1], 12)) * 0.6;
      this.nows.push({ now, next, last: -1 });
    }
  }

  private startBed(bed: Bed, t: number): void {
    const buffer = this.shelf.bed(bed.sound);
    const filter = this.keep(this.audio.createBiquadFilter());
    filter.type = bed.filter;
    filter.frequency.value = bed.hz;
    filter.Q.value = bed.q;
    const level = this.keep(this.audio.createGain());
    level.gain.value = 0; // `plan` brings it in.
    filter.connect(level).connect(this.fader.node);
    // Left and right play the same samples at two speeds: together they do not repeat for minutes.
    for (const [side, speed] of [
      [-0.6, 1],
      [0.6, 0.887],
    ] as const) {
      const source = this.audio.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.playbackRate.value = speed;
      const pan = this.audio.createStereoPanner();
      pan.pan.value = side;
      source.connect(pan).connect(filter);
      source.start(t, this.rng() * buffer.duration);
      this.track(source, [pan]);
    }
    this.beds.push({ bed, gain: level.gain, hz: filter.frequency, next: t });
  }

  plan(until: number): void {
    const soon = this.audio.currentTime + 0.03;
    // One bed at a time: to make one takes a moment, and the game must not stop for it.
    const bed = this.waiting.shift();
    if (bed) this.startBed(bed, soon);
    for (const item of this.beds) {
      while (item.next < until) {
        const at = Math.max(item.next, soon);
        const wait = between(this.rng, ...item.bed.every);
        const force = this.rng();
        item.gain.setTargetAtTime(
          item.bed.level * (item.bed.low + (1 - item.bed.low) * force),
          at,
          wait / 2.5,
        );
        if (item.bed.open)
          item.hz.setTargetAtTime(item.bed.hz * item.bed.open ** force, at, wait / 2.5);
        item.next = at + wait;
      }
    }
    for (const item of this.nows) {
      const { now } = item;
      while (item.next < until) {
        const at = Math.max(item.next, soon);
        if (now.steady) {
          this.play(this.shelf.small(now.sound, 0), at, now.level, 0.35);
        } else {
          const next = Math.floor(this.rng() * (VARIANTS - 1));
          item.last = next >= item.last ? next + 1 : next;
          this.play(
            this.shelf.small(now.sound, item.last % VARIANTS),
            at,
            now.level * between(this.rng, 0.35, 1),
            between(this.rng, -0.8, 0.8),
            between(this.rng, 0.93, 1.07),
          );
        }
        item.next = at + between(this.rng, ...now.every);
      }
    }
  }
}

class MusicPlayer extends Player {
  private notes: MusicNote[] = [];
  private start: number;
  private next: number;

  constructor(
    audio: BaseAudioContext,
    shelf: Shelf,
    rng: Rng,
    out: AudioNode,
    readonly id: ThemeId,
    private readonly layers: () => Layers,
    wait: number,
  ) {
    super(audio, shelf, rng, out, 0.4);
    this.start = this.next = audio.currentTime + wait;
  }

  plan(until: number): void {
    if (this.leaving) return;
    const soon = this.audio.currentTime + 0.03;
    if (this.notes.length === 0 && this.next < until) {
      const music = writeMusic(THEMES[this.id], this.layers(), this.rng);
      this.start = Math.max(this.next, soon);
      this.notes = music.notes;
      this.next = this.start + music.length + music.rest;
    }
    for (let note = this.notes[0]; note && this.start + note.at < until; note = this.notes[0]) {
      // After a long stop of the page, the rest of the phrase moves. No pile of late notes.
      const late = soon - (this.start + note.at);
      if (late > 0) {
        this.start += late;
        this.next += late;
      }
      this.sound(note, this.start + note.at);
      this.notes.shift();
    }
  }

  private sound(note: MusicNote, at: number): void {
    const gain = note.gain * PART_LEVEL[note.part];
    if (note.part === 'pad') {
      this.pad(hzOf(note.midi), at, note.length, gain);
      return;
    }
    const level = this.play(this.shelf.note(note), at, gain, PART_SIDE[note.part]);
    // The finger leaves the string.
    if (note.part === 'bass') level.gain.setTargetAtTime(0, at + note.length, 0.12);
    if (note.part === 'guitar' || note.part === 'second')
      level.gain.setTargetAtTime(0, at + note.length + 0.6, 0.35);
  }

  private pad(hz: number, at: number, length: number, gain: number): void {
    const tone = this.audio.createOscillator();
    tone.type = 'triangle';
    tone.frequency.value = hz;
    tone.detune.value = between(this.rng, -5, 5);
    const level = this.audio.createGain();
    level.gain.setValueAtTime(0, at);
    level.gain.setTargetAtTime(gain, at, length * 0.3);
    level.gain.setTargetAtTime(0, at + length, 0.5);
    tone.connect(level).connect(this.fader.node);
    tone.start(at);
    tone.stop(at + length + 4);
    this.track(tone, [level]);
  }
}

export class SoundEngine {
  private readonly shelf: Shelf;
  private readonly places: Fader;
  private readonly music: Fader;
  private readonly musicIn: BiquadFilterNode;
  private readonly fixed: AudioNode[];
  private players: Player[] = [];
  private place: { id: PlaceId; player: PlacePlayer } | null = null;
  private theme: MusicPlayer | null = null;
  private layers: Layers = { bass: false, second: false, percussion: false };

  constructor(
    private readonly audio: BaseAudioContext,
    out: AudioNode,
    private readonly rng: Rng = Math.random,
  ) {
    this.shelf = new Shelf(audio, rng);
    this.places = new Fader(audio);
    this.music = new Fader(audio);
    const placesLevel = audio.createGain();
    placesLevel.gain.value = PLACES_LEVEL;
    placesLevel.connect(this.places.node).connect(out);

    // Music: a warm tone, then dry sound and a small stone room together.
    this.musicIn = audio.createBiquadFilter();
    this.musicIn.type = 'lowpass';
    this.musicIn.frequency.value = 3400;
    this.musicIn.Q.value = 0.3;
    const dry = audio.createGain();
    dry.gain.value = MUSIC_LEVEL;
    const wet = audio.createGain();
    wet.gain.value = MUSIC_LEVEL * 0.3;
    const room = audio.createConvolver();
    room.normalize = false;
    const [left, right] = makeRoom(audio.sampleRate, rng);
    const buffer = audio.createBuffer(2, left.length, audio.sampleRate);
    buffer.copyToChannel(left, 0);
    buffer.copyToChannel(right, 1);
    room.buffer = buffer;
    this.musicIn.connect(dry).connect(this.music.node);
    this.musicIn.connect(room).connect(wet).connect(this.music.node);
    this.music.node.connect(out);
    this.placesIn = placesLevel;
    this.fixed = [placesLevel, this.places.node, this.musicIn, dry, room, wet, this.music.node];
  }

  private readonly placesIn: GainNode;

  setMix(mix: Mix): void {
    for (const [fader, to] of [
      [this.music, mix.music],
      [this.places, mix.places],
    ] as const) {
      if (fader.target === to) continue;
      const { wait, tau } = glideFor(fader.target, to);
      fader.glide(to, tau, wait);
    }
  }

  /** The new place fades in while the old one fades out. Null = no sound of a place. */
  setPlace(id: PlaceId | null): void {
    if (this.place?.id === id || (!this.place && !id)) return;
    this.place?.player.leave(PLACE_FADE);
    this.place = null;
    if (!id) return;
    const player = new PlacePlayer(this.audio, this.shelf, this.rng, this.placesIn, id);
    this.players.push(player);
    this.place = { id, player };
    player.plan(this.audio.currentTime + LOOK_AHEAD);
  }

  setTheme(id: ThemeId | null): void {
    if (this.theme?.id === id || (!this.theme && !id)) return;
    const first = !this.theme;
    this.theme?.leave(MUSIC_FADE);
    this.theme = null;
    if (!id) return;
    this.theme = new MusicPlayer(
      this.audio,
      this.shelf,
      this.rng,
      this.musicIn,
      id,
      () => this.layers,
      first ? 1.5 : MUSIC_FADE + 0.5,
    );
    this.players.push(this.theme);
    this.theme.plan(this.audio.currentTime + LOOK_AHEAD);
  }

  /** New instruments join at the start of the next phrase, never in the middle. */
  setLayers(layers: Layers): void {
    this.layers = layers;
  }

  tick(): void {
    this.players = this.players.filter((player) => !player.finish());
    const until = this.audio.currentTime + LOOK_AHEAD;
    for (const player of this.players) player.plan(until);
  }

  /** Sources that play or wait. Tests use it to find leaks. */
  get liveSources(): number {
    return this.players.reduce((sum, player) => sum + player.size, 0);
  }

  dispose(): void {
    for (const player of this.players) player.drop();
    this.players = [];
    this.place = null;
    this.theme = null;
    for (const node of this.fixed) node.disconnect();
  }
}
