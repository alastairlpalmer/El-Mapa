/**
 * Plays Spanish audio for the screens. Voice file first, then the browser voice
 * (src/services/tts.ts). One sound at a time. Replays are never recorded.
 */
import { speak, stopSpeaking, SLOW_RATE } from '@/services/tts';
import { useGameStore } from '@/store/gameStore';

export interface SpanishSound {
  speak: string;
  audio?: string | null;
}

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
  return speak(sound.speak, { rate, ...(sound.audio ? { audio: sound.audio } : {}) });
}

export function stopSpanish(): void {
  stopSpeaking();
}
