import { afterEach, describe, expect, it, vi } from 'vitest';
import { glideFor, layersFor, mixFor, type MixState } from '@/sound/mix';
import { readVolume, useVolumeStore } from '@/sound/settings';

const HOME: MixState = {
  music: 'normal',
  places: 'normal',
  moment: 'home',
  voice: false,
  listening: false,
};

afterEach(() => localStorage.clear());

describe('the mix', () => {
  it('is silent while the microphone listens, also when a voice plays', () => {
    expect(mixFor({ ...HOME, listening: true, voice: true })).toEqual({ music: 0, places: 0 });
  });

  it('goes at least 12 dB down under a voice', () => {
    const under = mixFor({ ...HOME, voice: true });
    expect(20 * Math.log10(under.music)).toBeLessThan(-12);
    expect(20 * Math.log10(under.places)).toBeLessThan(-12);
  });

  it('is quieter in a task than at home', () => {
    const [home, story, task] = (['home', 'story', 'task'] as const).map(
      (moment) => mixFor({ ...HOME, moment }).music,
    );
    expect(home).toBeGreaterThan(story ?? 0);
    expect(story).toBeGreaterThan(task ?? 0);
  });

  it('follows the settings', () => {
    expect(mixFor({ ...HOME, music: 'off' })).toEqual({ music: 0, places: 1 });
    expect(mixFor({ ...HOME, places: 'soft' }).places).toBeLessThan(1);
  });

  it('goes down fast and comes back slowly', () => {
    expect(glideFor(1, 0).tau).toBeLessThan(0.05);
    expect(glideFor(1, 0.2).tau).toBeLessThan(0.1);
    expect(glideFor(1, 0.2).wait).toBe(0);
    expect(glideFor(0.2, 1).tau).toBeGreaterThan(0.8);
    expect(glideFor(0.2, 1).wait).toBeGreaterThan(0);
  });

  it('adds one instrument after the other as the village gets its colour', () => {
    const count = (colour: number, full = false) =>
      Object.values(layersFor(colour, full)).filter(Boolean).length;
    expect([0, 0.3, 0.6, 1].map((c) => count(c))).toEqual([0, 1, 2, 3]);
    expect(count(0, true)).toBe(3);
  });
});

describe('the volume settings', () => {
  it('start soft for music and normal for places', () => {
    expect(readVolume('music')).toBe('soft');
    expect(readVolume('places')).toBe('normal');
  });

  it('stay on this device', () => {
    useVolumeStore.getState().setMusic('off');
    useVolumeStore.getState().setPlaces('soft');
    expect(readVolume('music')).toBe('off');
    expect(readVolume('places')).toBe('soft');
    expect(useVolumeStore.getState()).toMatchObject({ music: 'off', places: 'soft' });
  });

  it('are off for a player who already switched the game sounds off', () => {
    localStorage.setItem('el-mapa.sounds', 'off');
    expect(readVolume('music')).toBe('off');
    expect(readVolume('places')).toBe('off');
  });

  it('use the defaults when the browser keeps nothing', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('private mode');
    });
    expect(readVolume('music')).toBe('soft');
    get.mockRestore();
  });
});
