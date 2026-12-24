import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { portraitFaces } from '@/ui/portraits';

describe('portraits', () => {
  it('have every face of every speaker as a file', () => {
    const zone1 = ['javi', 'carmen', 'tomas', 'pilar', 'paco', 'ines', 'lucia', 'radio'];
    const zone2 = ['iker', 'txuri', 'maite', 'andres', 'elena', 'martin'];
    const zone3 = ['raquel', 'yusuf', 'pedro', 'leonor', 'gonzalo', 'sara'];
    const zone5 = ['aurora', 'quijote', 'sancho', 'lazaro', 'ciego', 'poeta', 'princesa'];
    const zone6 = ['marta', 'leo', 'sofia', 'mateo', 'valentina', 'yolanda'];
    const zone7 = ['candela', 'fermin', 'pepa', 'hale', 'arguelles', 'anselmo'];
    for (const id of [...zone1, ...zone2, ...zone3, ...zone5, ...zone6, ...zone7]) {
      const faces = portraitFaces(id);
      expect(faces?.rest, id).toBeTruthy();
      for (const path of Object.values(faces ?? {}))
        expect(existsSync(resolve(process.cwd(), 'assets', path)), path).toBe(true);
    }
  });

  it('are empty for a speaker with no picture', () => {
    expect(portraitFaces('rosa')).toBeNull();
  });
});
