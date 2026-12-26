import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { speak } from '@/services/tts';
import { playSpanish, stopSpanish, useVoice } from '@/ui/audio';

vi.mock('@/services/tts', () => ({ speak: vi.fn(), stopSpeaking: vi.fn(), SLOW_RATE: 0.75 }));

beforeEach(() => useVoice.setState({ playing: false, silent: false }));
afterEach(() => vi.mocked(speak).mockReset());

describe('playSpanish', () => {
  it('tells the player when a line makes no sound, until a line plays', async () => {
    vi.mocked(speak).mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    await playSpanish({ speak: 'a' });
    expect(useVoice.getState()).toEqual({ playing: false, silent: true });
    await playSpanish({ speak: 'a' });
    expect(useVoice.getState()).toEqual({ playing: false, silent: false });
  });

  it('a line that the game stopped is not a silent line', async () => {
    let end: (played: boolean) => void = () => undefined;
    vi.mocked(speak).mockReturnValueOnce(new Promise((resolve) => (end = resolve)));
    const playing = playSpanish({ speak: 'a' });
    stopSpanish();
    end(false);
    await playing;
    expect(useVoice.getState().silent).toBe(false);
  });
});
