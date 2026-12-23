import { afterEach, describe, expect, it } from 'vitest';
import { SCORES, playSound, useSoundStore } from '@/ui/sfx';

afterEach(() => useSoundStore.getState().setOn(true));

describe('game sounds', () => {
  it('are soft and short, and the wrong sound is one low tone', () => {
    for (const notes of Object.values(SCORES)) {
      for (const note of notes) {
        expect(note.gain).toBeLessThanOrEqual(0.4);
        // No sound needs its own stop button (WCAG 1.4.2: 3 seconds).
        expect(note.at + note.length).toBeLessThan(3);
      }
    }
    expect(SCORES.not_yet).toHaveLength(1);
    expect(SCORES.not_yet[0]?.hz).toBeLessThan(250);
  });

  it('keep the switch on this device', () => {
    useSoundStore.getState().setOn(false);
    expect(localStorage.getItem('el-mapa.sounds')).toBe('off');
    expect(useSoundStore.getState().on).toBe(false);
  });

  it('do nothing in a browser with no Web Audio', () => {
    expect(() => playSound('restore')).not.toThrow();
  });
});
