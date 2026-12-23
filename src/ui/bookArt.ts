/**
 * The pictures of Rosa's book (source: scripts/art/sources/book.mjs).
 * Pins are at a share of the painted map, in percent.
 */
export const MAP_PICTURE = 'art/book/mapa.webp';

export const MAP_PINS: Readonly<Record<number, { x: number; y: number }>> = {
  1: { x: 52.8, y: 55.7 },
  2: { x: 29.7, y: 25.1 },
  3: { x: 46, y: 43.4 },
  5: { x: 60, y: 65 },
  6: { x: 49.5, y: 34 },
};

const REGIONS = [1, 2, 3, 5, 6];

/** The painting that the map pieces of a zone make. */
export const regionPicture = (zone: number): string =>
  `art/book/region-${REGIONS.includes(zone) ? zone : 1}.webp`;

/** The places that have a small picture. A new place needs a picture in book.mjs. */
export const STOP_PLACES: readonly string[] = [
  'casa',
  'plaza',
  'panaderia',
  'casa-carmen',
  'mercado',
  'torre-reloj',
  'roncesvalles',
  'pamplona',
  'meseta',
  'leon',
  'astorga',
  'cebreiro',
  'santiago',
  'toledo',
  'zocodover',
  'escuela',
  'juderia',
  'molino',
  'biblioteca',
  'mancha',
  'tormes',
  'sevilla',
  'palacio',
  'emisora',
  'estudio',
  'archivo',
];

export const stopPicture = (place: string): string | null =>
  STOP_PLACES.includes(place) ? `art/book/stop-${place}.webp` : null;
