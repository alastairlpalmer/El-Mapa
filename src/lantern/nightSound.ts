/** Crickets, made in code. Very quiet, so the voice is always clear. Returns "stop". */
import { useSoundStore } from '@/ui/sfx';

const LEVEL = 0.012;

export function startNight(): () => void {
  if (typeof AudioContext === 'undefined' || !useSoundStore.getState().on) return () => undefined;
  const audio = new AudioContext();
  const out = audio.createGain();
  out.gain.value = LEVEL;
  out.connect(audio.destination);
  const chirp = (at: number, hz: number) => {
    const tone = audio.createOscillator();
    const level = audio.createGain();
    tone.frequency.value = hz;
    level.gain.setValueAtTime(0, at);
    for (let i = 0; i < 4; i += 1) {
      level.gain.linearRampToValueAtTime(1, at + i * 0.05 + 0.015);
      level.gain.linearRampToValueAtTime(0, at + i * 0.05 + 0.04);
    }
    tone.connect(level).connect(out);
    tone.start(at);
    tone.stop(at + 0.25);
  };
  const timer = window.setInterval(() => {
    if (audio.state !== 'running' || document.hidden) return;
    chirp(audio.currentTime + Math.random() * 0.3, 4300);
    if (Math.random() < 0.5) chirp(audio.currentTime + 0.45, 3900);
  }, 1100);
  return () => {
    window.clearInterval(timer);
    void audio.close();
  };
}
