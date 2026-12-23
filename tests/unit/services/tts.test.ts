import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getTtsSupport, pickSpanishVoice, speak } from '@/services/tts';

const v = (lang: string, name: string, localService = true) => ({ lang, name, localService });

describe('pickSpanishVoice', () => {
  it('returns null when there is no Spanish voice', () => {
    expect(pickSpanishVoice([v('en-GB', 'Daniel'), v('fr-FR', 'Amelie')])).toBeNull();
    expect(pickSpanishVoice([])).toBeNull();
  });

  it('prefers a voice from Spain to other Spanish voices', () => {
    const voices = [v('es-MX', 'Paulina'), v('es-US', 'Google español'), v('es-ES', 'Monica')];
    expect(pickSpanishVoice(voices)?.name).toBe('Monica');
  });

  it('accepts the underscore form of the language code', () => {
    expect(pickSpanishVoice([v('es_ES', 'Android voice')])?.name).toBe('Android voice');
  });

  it('prefers a higher-quality voice of the same language', () => {
    const voices = [v('es-ES', 'Jorge'), v('es-ES', 'Microsoft Elvira Online (Natural)', false)];
    expect(pickSpanishVoice(voices)?.name).toContain('Natural');
  });

  it('uses another Spanish voice when Spain is not available', () => {
    expect(pickSpanishVoice([v('en-US', 'Alex'), v('es-MX', 'Paulina')])?.name).toBe('Paulina');
  });
});

describe('without browser speech', () => {
  it('reports that speech is not supported and does not throw', async () => {
    expect(await getTtsSupport()).toBe('unsupported');
    expect(await speak('texto')).toBe(false);
  });
});

describe('with a voice file', () => {
  class FakePlayer {
    static last: FakePlayer;
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    src = '';
    playbackRate = 1;
    pause = vi.fn();
    play = vi.fn(() => Promise.resolve());
    constructor() {
      FakePlayer.last = this;
    }
  }
  const answer = (type: string, ok = true) =>
    vi.fn(() =>
      Promise.resolve(
        new Response('x', { status: ok ? 200 : 404, headers: { 'content-type': type } }),
      ),
    );

  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('Audio', FakePlayer);
    URL.createObjectURL = () => 'blob:voice';
    URL.revokeObjectURL = () => undefined;
  });
  afterEach(() => vi.unstubAllGlobals());

  it('plays the file at the asked speed, with no browser voice', async () => {
    vi.stubGlobal('fetch', answer('audio/mpeg'));
    const tts = await import('@/services/tts');
    const done = tts.speak('texto', { audio: 'audio/voice/a.mp3', rate: 0.75 });
    await vi.waitFor(() => expect(FakePlayer.last?.play).toHaveBeenCalled());
    expect(FakePlayer.last.playbackRate).toBe(0.75);
    FakePlayer.last.onended?.();
    expect(await done).toBe(true);
  });

  it('ends with false when the player stops the sound', async () => {
    vi.stubGlobal('fetch', answer('audio/mpeg'));
    const tts = await import('@/services/tts');
    const done = tts.speak('texto', { audio: 'audio/voice/a.mp3' });
    await vi.waitFor(() => expect(FakePlayer.last?.onended).not.toBeNull());
    tts.stopSpeaking();
    expect(await done).toBe(false);
  });

  it('does not play a missing file, or a web page in its place', async () => {
    for (const fetcher of [answer('audio/mpeg', false), answer('text/html')]) {
      vi.stubGlobal('fetch', fetcher);
      const tts = await import('@/services/tts');
      expect(await tts.speak('texto', { audio: 'audio/voice/a.mp3' })).toBe(false);
    }
  });
});
