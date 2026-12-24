/**
 * Speech recognition (Phase 2). A thin wrapper over the browser's Web Speech
 * API, set to Castilian Spanish (es-ES).
 *
 * Browser support is not reliable (PLAN "Rules for all tasks"), so every
 * speaking task also has a typed answer. This service never throws: it
 * returns a result that the screen can show.
 *
 * | Result            | Meaning                                             |
 * | ----------------- | --------------------------------------------------- |
 * | ok                | Text was heard. `transcripts` holds 1 to 5 guesses. |
 * | not_supported     | This browser has no speech recognition.             |
 * | denied            | The player (or the browser) blocked the microphone. |
 * | no_speech         | Nothing was heard before the time ran out.          |
 * | error             | Any other failure (network, audio device).          |
 */
import { create } from 'zustand';
import type { CheckAnswer } from '@/engine/contracts';

export const SPEECH_LANG = 'es-ES';
/** The guesses to ask for. More guesses = more chances to match an answer. */
export const SPEECH_MAX_ALTERNATIVES = 5;
/** Stop listening after this time, even if the browser does not. */
export const SPEECH_TIMEOUT_MS = 8000;

export type SpeechResult =
  | { ok: true; transcripts: string[] }
  | { ok: false; reason: 'not_supported' | 'denied' | 'no_speech' | 'error' };

/** The part of the Web Speech API that this service uses. */
interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string; confidence?: number }>>;
}

type RecognitionConstructor = new () => RecognitionLike;

function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechSupported(): boolean {
  return recognitionConstructor() !== null;
}

let active: RecognitionLike | null = null;

/** True while the microphone listens. The music and the places are then silent. */
export const useListening = create<{ listening: boolean }>()(() => ({ listening: false }));

function setActive(recognition: RecognitionLike | null): void {
  active = recognition;
  useListening.setState({ listening: recognition !== null });
}

/** Stops the current listening, if any. Its promise resolves with "no_speech". */
export function stopListening(): void {
  active?.stop();
}

/** Listens once. The promise always resolves. */
export function listenOnce(timeoutMs = SPEECH_TIMEOUT_MS): Promise<SpeechResult> {
  const Recognition = recognitionConstructor();
  if (!Recognition) return Promise.resolve({ ok: false, reason: 'not_supported' });

  return new Promise<SpeechResult>((resolve) => {
    let done = false;
    const finish = (result: SpeechResult): void => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (active === recognition) setActive(null);
      resolve(result);
    };

    let recognition: RecognitionLike;
    try {
      active?.abort();
      recognition = new Recognition();
    } catch {
      resolve({ ok: false, reason: 'error' });
      return;
    }
    setActive(recognition);
    recognition.lang = SPEECH_LANG;
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.maxAlternatives = SPEECH_MAX_ALTERNATIVES;

    recognition.onresult = (event) => {
      const first = event.results[0];
      const transcripts: string[] = [];
      if (first) {
        for (let i = 0; i < first.length; i += 1) {
          const text = first[i]?.transcript.trim();
          if (text) transcripts.push(text);
        }
      }
      finish(
        transcripts.length > 0 ? { ok: true, transcripts } : { ok: false, reason: 'no_speech' },
      );
    };
    recognition.onerror = (event) => {
      const denied = event.error === 'not-allowed' || event.error === 'service-not-allowed';
      const silent = event.error === 'no-speech' || event.error === 'aborted';
      finish({ ok: false, reason: denied ? 'denied' : silent ? 'no_speech' : 'error' });
    };
    recognition.onend = () => finish({ ok: false, reason: 'no_speech' });

    const timer = setTimeout(() => {
      recognition.abort();
      finish({ ok: false, reason: 'no_speech' });
    }, timeoutMs);

    try {
      recognition.start();
    } catch {
      finish({ ok: false, reason: 'error' });
    }
  });
}

/**
 * The first transcript that the answer checker accepts, or null.
 * Speech mode forgives accents and small slips.
 */
export function matchTranscript(
  transcripts: readonly string[],
  accepted: string[],
  check: CheckAnswer,
  zone = 1,
): string | null {
  for (const transcript of transcripts) {
    const result = check(transcript, accepted, { mode: 'speech', zone });
    if (result.verdict === 'correct' || result.verdict === 'correct_with_note') return transcript;
  }
  return null;
}

/**
 * dialogue_choice by voice: the option whose Spanish text the player said.
 * Returns the option id, or null when no option matches.
 */
export function matchSpokenOption(
  transcripts: readonly string[],
  options: readonly { id: string; speak: string | null }[],
  check: CheckAnswer,
  zone = 1,
): string | null {
  for (const transcript of transcripts) {
    for (const option of options) {
      if (option.speak === null) continue;
      const result = check(transcript, [option.speak], { mode: 'speech', zone });
      if (result.verdict === 'correct' || result.verdict === 'correct_with_note') return option.id;
    }
  }
  return null;
}
