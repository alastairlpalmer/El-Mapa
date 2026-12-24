import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkAnswer } from '@/services/answerChecker';
import {
  isSpeechSupported,
  listenOnce,
  matchSpokenOption,
  matchTranscript,
  SPEECH_LANG,
  useListening,
} from '@/services/speech';

type Handler = ((event: never) => void) | null;

class FakeRecognition {
  static last: FakeRecognition | null = null;
  lang = '';
  interimResults = true;
  maxAlternatives = 1;
  continuous = true;
  onresult: Handler = null;
  onerror: Handler = null;
  onend: (() => void) | null = null;
  started = false;
  constructor() {
    FakeRecognition.last = this;
  }
  start(): void {
    this.started = true;
  }
  stop(): void {
    this.onend?.();
  }
  abort(): void {
    this.onend?.();
  }
  say(...texts: string[]): void {
    const alternatives = texts.map((transcript) => ({ transcript }));
    (this.onresult as ((e: unknown) => void) | null)?.({ results: [alternatives] });
  }
  fail(error: string): void {
    (this.onerror as ((e: unknown) => void) | null)?.({ error });
  }
}

const w = window as unknown as Record<string, unknown>;

afterEach(() => {
  delete w.SpeechRecognition;
  delete w.webkitSpeechRecognition;
  FakeRecognition.last = null;
  vi.useRealTimers();
});

describe('speech recognition', () => {
  it('says "not supported" when the browser has no API', async () => {
    expect(isSpeechSupported()).toBe(false);
    await expect(listenOnce()).resolves.toEqual({ ok: false, reason: 'not_supported' });
  });

  it('listens in Castilian Spanish and returns the guesses', async () => {
    w.webkitSpeechRecognition = FakeRecognition;
    expect(isSpeechSupported()).toBe(true);
    const heard = listenOnce();
    const rec = FakeRecognition.last;
    expect(rec?.lang).toBe(SPEECH_LANG);
    expect(rec?.interimResults).toBe(false);
    expect(rec?.started).toBe(true);
    rec?.say(' hasta luego ', 'asta luego');
    await expect(heard).resolves.toEqual({ ok: true, transcripts: ['hasta luego', 'asta luego'] });
  });

  it('maps browser errors to calm reasons', async () => {
    w.SpeechRecognition = FakeRecognition;
    const denied = listenOnce();
    FakeRecognition.last?.fail('not-allowed');
    await expect(denied).resolves.toEqual({ ok: false, reason: 'denied' });

    const silent = listenOnce();
    FakeRecognition.last?.fail('no-speech');
    await expect(silent).resolves.toEqual({ ok: false, reason: 'no_speech' });

    const broken = listenOnce();
    FakeRecognition.last?.fail('network');
    await expect(broken).resolves.toEqual({ ok: false, reason: 'error' });
  });

  it('tells the music when the microphone is open', async () => {
    w.SpeechRecognition = FakeRecognition;
    const first = listenOnce();
    expect(useListening.getState().listening).toBe(true);
    const second = listenOnce(); // Ends the first one, and stays open.
    await first;
    expect(useListening.getState().listening).toBe(true);
    FakeRecognition.last?.say('hola');
    await second;
    expect(useListening.getState().listening).toBe(false);
  });

  it('stops after the time limit', async () => {
    vi.useFakeTimers();
    w.SpeechRecognition = FakeRecognition;
    const heard = listenOnce(1000);
    vi.advanceTimersByTime(1000);
    await expect(heard).resolves.toEqual({ ok: false, reason: 'no_speech' });
  });
});

describe('matching what was heard', () => {
  // Test data only.
  it('accepts the first guess that the checker accepts', () => {
    expect(matchTranscript(['ola', 'hola'], ['¡Hola!'], checkAnswer)).not.toBeNull();
    expect(matchTranscript(['adiós'], ['¡Hola!'], checkAnswer)).toBeNull();
  });

  it('finds the spoken option', () => {
    const options = [
      { id: 'o0', speak: '¡Hola!' },
      { id: 'o1', speak: '¡Adiós!' },
      { id: 'o2', speak: null },
    ];
    expect(matchSpokenOption(['adios'], options, checkAnswer)).toBe('o1');
    expect(matchSpokenOption(['gracias'], options, checkAnswer)).toBeNull();
  });
});
