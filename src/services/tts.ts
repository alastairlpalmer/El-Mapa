/**
 * Spanish audio. A voice file is used when the content has one.
 * Browser speech (SpeechSynthesis, es-ES) is the fallback for lines with no file.
 */

export const SLOW_RATE = 0.75;
/** No sound after this time = the browser cannot speak. */
const START_TIMEOUT_MS = 4000;

export interface VoiceLike {
  lang: string;
  name: string;
  localService?: boolean;
  default?: boolean;
}

const QUALITY_HINTS = ['natural', 'neural', 'premium', 'enhanced', 'google', 'online'];

function scoreVoice(voice: VoiceLike): number {
  const lang = voice.lang.replace('_', '-').toLowerCase();
  if (!lang.startsWith('es')) return -1;
  // The game uses Castilian Spanish. A voice from Spain is always preferred.
  let score = lang === 'es-es' ? 100 : lang === 'es' ? 40 : 20;
  const name = voice.name.toLowerCase();
  if (QUALITY_HINTS.some((hint) => name.includes(hint))) score += 10;
  if (voice.localService) score += 1;
  return score;
}

/** Chooses the best Spanish voice. Returns null if the browser has none. */
export function pickSpanishVoice<T extends VoiceLike>(voices: readonly T[]): T | null {
  let best: T | null = null;
  let bestScore = 0;
  for (const voice of voices) {
    const score = scoreVoice(voice);
    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }
  return best;
}

export type TtsSupport = 'ready' | 'no_spanish_voice' | 'unsupported';

export interface SpeakOptions {
  /** 1 = normal, 0.75 = slow. */
  rate?: number;
  /** Path of a voice file below the public folder, e.g. "audio/z1/la-mesa.mp3". */
  audio?: string;
}

function synth(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
    ? window.speechSynthesis
    : null;
}

let voicesReady: Promise<SpeechSynthesisVoice[]> | null = null;

/** Browsers load voices late. This waits for them (2 seconds maximum). */
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const engine = synth();
  if (!engine) return Promise.resolve([]);
  if (voicesReady) return voicesReady;
  voicesReady = new Promise((resolve) => {
    const now = engine.getVoices();
    if (now.length > 0) {
      resolve(now);
      return;
    }
    const done = () => resolve(engine.getVoices());
    engine.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 2000);
  });
  return voicesReady;
}

export async function getTtsSupport(): Promise<TtsSupport> {
  if (!synth()) return 'unsupported';
  return pickSpanishVoice(await loadVoices()) ? 'ready' : 'no_spanish_voice';
}

/** Goes up when the sound stops or a new sound starts. An old sound then knows that it is over. */
let turn = 0;
/** One player for all files: a phone allows sound for a player that a tap started. */
let player: HTMLAudioElement | null = null;
/** Ends the file that plays now. */
let endFile: ((played: boolean) => void) | null = null;

/** Stops all Spanish audio. */
export function stopSpeaking(): void {
  turn += 1;
  synth()?.cancel();
  player?.pause();
  endFile?.(false);
}

/**
 * Plays one voice file. The file is read in full first: the offline copy of the
 * game cannot answer the part requests that some browsers send for audio.
 */
async function playFile(path: string, rate: number, mine: number): Promise<boolean> {
  let url: string;
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}${path}`);
    // A server can answer a missing file with the start page.
    if (!response.ok || response.headers.get('content-type')?.includes('text/html')) return false;
    url = URL.createObjectURL(await response.blob());
  } catch {
    return false;
  }
  if (mine !== turn) {
    URL.revokeObjectURL(url);
    return false;
  }
  const audio = (player ??= new Audio());
  const played = await new Promise<boolean>((resolve) => {
    endFile = resolve;
    audio.onended = () => resolve(true);
    audio.onerror = () => resolve(false);
    audio.src = url;
    audio.defaultPlaybackRate = rate;
    audio.playbackRate = rate;
    audio.preservesPitch = true;
    audio.play().catch(() => resolve(false));
  });
  if (mine === turn) endFile = null;
  URL.revokeObjectURL(url);
  return played;
}

/**
 * Says a Spanish text. Resolves when the audio ends.
 * The result is false if no audio played (no voice, or the browser blocked it).
 * The caller then shows the text, so the player is never blocked.
 */
export async function speak(text: string, options: SpeakOptions = {}): Promise<boolean> {
  const rate = options.rate ?? 1;
  stopSpeaking();
  const mine = turn;
  if (options.audio && (await playFile(options.audio, rate, mine))) return true;
  if (mine !== turn) return false;

  const engine = synth();
  if (!engine) return false;
  const voices = await loadVoices();
  if (mine !== turn) return false;
  const voice = pickSpanishVoice(voices);
  // Some phones speak but list no voices: then ask by language only.
  if (!voice && voices.length > 0) return false;

  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? 'es-ES';
    utterance.rate = rate;
    // A browser with no speech engine sends no event at all. Do not wait for ever.
    const noStart = setTimeout(() => resolve(false), START_TIMEOUT_MS);
    utterance.addEventListener('start', () => clearTimeout(noStart), { once: true });
    utterance.addEventListener('end', () => resolve(true), { once: true });
    utterance.addEventListener('error', () => resolve(false), { once: true });
    engine.speak(utterance);
  });
}
