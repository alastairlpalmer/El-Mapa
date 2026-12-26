/**
 * Plays Spanish audio for the screens. Voice file first, then the browser voice
 * (src/services/tts.ts). One sound at a time. Replays are never recorded.
 */
import { speak, stopSpeaking, SLOW_RATE } from '@/services/tts';
import { create } from 'zustand';
import voiceFiles from '@/content/voiceFiles.json';
import { findVoiceFile } from '@/content/voiceKey';
import { useGameStore } from '@/store/gameStore';

export interface SpanishSound {
  speak: string;
  audio?: string | null;
  /** Character id. Each character has a voice. None = the narrator. */
  speaker?: string;
}

/** The voice file of a sound: from the content, or made by scripts/voices. */
function fileOf(sound: SpanishSound, text: string): string | null {
  const name = useGameStore.getState().profile?.playerName ?? '';
  return sound.audio ?? findVoiceFile(voiceFiles, text, sound.speaker, name);
}

/** Says the text. A full letter has a file for each line, so it plays line by line. */
async function say(sound: SpanishSound, rate: number, isCurrent: () => boolean): Promise<boolean> {
  const texts = sound.audio ? [sound.speak] : sound.speak.split('\n');
  let played = false;
  for (const text of texts) {
    if (!isCurrent()) return false;
    const audio = fileOf(sound, text);
    if (await speak(text, { rate, ...(audio ? { audio } : {}) })) played = true;
  }
  return played;
}

/**
 * playing: a voice plays now, and the speaker moves their mouth.
 * silent: the last line made no sound (no file and no browser voice). The game tells the player.
 */
export const useVoice = create<{ playing: boolean; silent: boolean }>()(() => ({
  playing: false,
  silent: false,
}));
let voiceId = 0;

/** The normal and slow rates for the "Voice speed" setting (task-components 7.2). */
export function rates(): { normal: number; slow: number } {
  const normal = useGameStore.getState().profile?.settings.audioRate ?? 1;
  return { normal, slow: normal <= SLOW_RATE ? 0.6 : SLOW_RATE };
}

export function playSpanish(
  sound: SpanishSound,
  speed: 'normal' | 'slow' = 'normal',
): Promise<boolean> {
  const rate = rates()[speed];
  const id = (voiceId += 1);
  useVoice.setState({ playing: true });
  return say(sound, rate, () => id === voiceId)
    .then((played) => {
      // A sound that a newer sound stopped is not a problem.
      if (id === voiceId) useVoice.setState({ silent: !played });
      return played;
    })
    .finally(() => {
      // A newer sound can be on already.
      if (id === voiceId) useVoice.setState({ playing: false });
    });
}

export function stopSpanish(): void {
  voiceId += 1;
  useVoice.setState({ playing: false });
  stopSpeaking();
}
