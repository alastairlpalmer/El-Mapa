import { describe, expect, it } from 'vitest';
import { listSceneIds } from '@/scenes/defs';
import { PLACES, placeOf, SCENE_PLACES, themeOf } from '@/sound/places';

describe('the sound of a scene', () => {
  it('is chosen for every scene, and no line is left from an old scene', () => {
    expect(Object.keys(SCENE_PLACES).sort()).toEqual(listSceneIds().sort());
    for (const id of listSceneIds()) expect(PLACES[placeOf(id)].beds.length).toBeGreaterThan(0);
  });

  it('has a default for a new scene', () => {
    expect(placeOf('camino.new')).toBe('hills');
    expect(placeOf('unknown')).toBe('plaza');
    expect(placeOf('constructor')).toBe('plaza');
  });

  it('is the night on a walk with the lantern', () => {
    expect(placeOf('plaza.main', true)).toBe('night');
  });

  it('gives each region its own music', () => {
    expect(themeOf('casa.hall')).toBe('villaluz');
    expect(themeOf('plaza.main')).toBe('villaluz');
    expect(themeOf('fiesta.plaza')).toBe('fiesta');
    expect(themeOf('libro.mancha')).toBe('libros');
    expect(themeOf(null)).toBe('villaluz');
    const regions = ['casa.hall', 'camino.leon', 'toledo.calle', 'americas.lago', 'hoy.estudio'];
    expect(new Set(regions.map(themeOf)).size).toBe(regions.length);
  });
});
