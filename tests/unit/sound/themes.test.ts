import { describe, expect, it } from 'vitest';
import { layersFor } from '@/sound/mix';
import { seeded } from '@/sound/random';
import { pitchOf, THEMES, writeMusic } from '@/sound/themes';

const themes = Object.entries(THEMES);
const alone = layersFor(0);
const band = layersFor(1);

describe.each(themes)('the theme %s', (_, theme) => {
  it('stays in its scale and in the range of a guitar', () => {
    const scale = new Set(theme.scale.map((n) => (theme.home + n) % 12));
    for (let seed = 0; seed < 20; seed += 1) {
      for (const note of writeMusic(theme, band, seeded(seed)).notes) {
        expect(note.gain).toBeGreaterThan(0);
        expect(note.gain).toBeLessThanOrEqual(1);
        expect(note.at).toBeGreaterThanOrEqual(0);
        if (note.part === 'palma' || note.part === 'cajon') continue;
        expect(scale).toContain(note.midi % 12);
        expect(note.midi).toBeGreaterThanOrEqual(note.part === 'bass' ? 38 : 45);
        expect(note.midi).toBeLessThanOrEqual(81);
      }
    }
  });

  it('fills its bars, in time order, and then rests', () => {
    for (const phrase of theme.phrases) {
      const beats = phrase.chords.length * theme.beats;
      for (const [at, , length] of phrase.melody) expect(at + length).toBeLessThanOrEqual(beats);
    }
    for (let seed = 0; seed < 20; seed += 1) {
      const { notes, length, rest } = writeMusic(theme, band, seeded(seed));
      expect(notes.map((n) => n.at)).toEqual(notes.map((n) => n.at).sort((a, b) => a - b));
      expect(length).toBeLessThan(35);
      expect(rest).toBeGreaterThanOrEqual(theme.fullBand ? 4 : 12);
    }
  });
});

describe('the instruments', () => {
  const theme = THEMES.villaluz;
  const parts = (colour: number) =>
    new Set(writeMusic(theme, layersFor(colour), seeded(1)).notes.map((n) => n.part));

  it('start with one guitar', () => {
    expect([...parts(0)]).toEqual(['guitar']);
    expect(parts(0.3)).toContain('bass');
    expect(parts(0.5)).toContain('second');
    expect(parts(1)).toContain('palma');
  });

  it('never play two turns in the same way', () => {
    const rng = seeded(3);
    const first = writeMusic(theme, alone, rng);
    expect(writeMusic(theme, alone, rng)).not.toEqual(first);
  });

  it('find a note below and above the home note', () => {
    expect(pitchOf(theme, 0)).toBe(62);
    expect(pitchOf(theme, 7)).toBe(74);
    expect(pitchOf(theme, -1)).toBe(61);
  });
});
