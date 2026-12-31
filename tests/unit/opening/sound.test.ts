import { describe, expect, it } from 'vitest';
import { BEATS, FLOOD, LEAVE_MS, STOPS, WORD_FLIGHTS } from '@/opening/film';
import { filmNotes, windAt } from '@/opening/sound';

const notes = filmNotes();
const at = (time: number, voice: string) => notes.filter((n) => n.at === time && n.voice === voice);

describe('the sound of the opening film', () => {
  it('has a bell for each stop and for each word, at the moment of the picture', () => {
    for (const { at: time } of STOPS) expect(at(time, 'bell')).toHaveLength(1);
    for (const { lands } of WORD_FLIGHTS) expect(at(lands, 'bell').length).toBeGreaterThan(0);
    expect(at(FLOOD.from, 'bass')).toHaveLength(1);
    expect(at(BEATS.title, 'page')).toHaveLength(1);
  });

  it('starts every note inside the film, and no note is too loud', () => {
    for (const note of notes) {
      expect(note.at).toBeGreaterThanOrEqual(0);
      expect(note.at).toBeLessThan(BEATS.end + LEAVE_MS);
      expect(note.gain).toBeLessThan(1);
      expect(Math.abs(note.side)).toBeLessThanOrEqual(1);
    }
  });

  it('makes the wind follow the globe: fast at the start, still at the stops', () => {
    expect(windAt(300)).toBeGreaterThan(0.5);
    expect(windAt(BEATS.follow)).toBeLessThan(0.05);
    expect(windAt(10_000)).toBeGreaterThan(0.3);
    expect(windAt(BEATS.end + LEAVE_MS)).toBe(1);
  });
});
