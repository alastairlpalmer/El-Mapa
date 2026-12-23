import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getContent } from '@/content';
import { MAP_PICTURE, MAP_PINS, regionPicture, STOP_PLACES, stopPicture } from '@/ui/bookArt';

const inAssets = (path: string) => existsSync(join(process.cwd(), 'assets', path));

describe('the pictures of the book', () => {
  it('has a file for the map, each region and each place', () => {
    const files = [MAP_PICTURE, 'art/book/title.webp', regionPicture(5)];
    for (const zone of Object.keys(MAP_PINS)) files.push(regionPicture(Number(zone)));
    for (const place of STOP_PLACES) files.push(stopPicture(place)!);
    expect(files.filter((file) => !inAssets(file))).toEqual([]);
  });

  it('has no picture for an unknown place, and a picture for an unknown region', () => {
    expect(stopPicture('nowhere')).toBeNull();
    expect(regionPicture(99)).toBe(regionPicture(1));
  });

  it('gives each postcard its picture', () => {
    const cards = getContent().bundle.zones.flatMap((zone) => zone.postcards.map((p) => p.data));
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.filter((c) => !c.image || !inAssets(c.image)).map((c) => c.id)).toEqual([]);
  });
});
