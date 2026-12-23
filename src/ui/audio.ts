/**
 * Plays Spanish audio for the screens. Voice file first, then the browser voice
 * (src/services/tts.ts). One sound at a time. Replays are never recorded.
 */
import { speak, stopSpeaking, SLOW_RATE } from '@/services/tts';
import { create } from 'zustand';
import { useGameStore } from '@/store/gameStore';

export interface SpanishSound {
  speak: string;
  audio?: string | null;
}

/** True while a voice plays. The speaker moves their mouth. */
export const useVoice = create<{ playing: boolean }>()(() => ({ playing: false }));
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
  return speak(sound.speak, { rate, ...(sound.audio ? { audio: sound.audio } : {}) }).finally(
    () => {
      // A newer sound can be on already.
      if (id === voiceId) useVoice.setState({ playing: false });
    },
  );
}

export function stopSpanish(): void {
  voiceId += 1;
  useVoice.setState({ playing: false });
  stopSpeaking();
}
