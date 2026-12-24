/**
 * The pictures of Rosa's book (source: scripts/art/sources/book.mjs).
 * Pins are at a share of the painted map, in percent. `name` is the side of the pin where its name
 * stands, so that the names of all the regions fit.
 */
export const MAP_PICTURE = 'art/book/mapa.webp';

export interface MapPlace {
  x: number;
  y: number;
  name: 'left' | 'right' | 'top';
}

export const MAP_PINS: Readonly<Record<number, MapPlace>> = {
  1: { x: 52.8, y: 55.7, name: 'right' },
  2: { x: 29.7, y: 25.1, name: 'top' },
  3: { x: 46, y: 43.4, name: 'left' },
  5: { x: 60, y: 65, name: 'left' },
  6: { x: 49.5, y: 34, name: 'right' },
  7: { x: 35.5, y: 76, name: 'right' },
};

const REGIONS = [1, 2, 3, 4, 5, 6, 7];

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
  'tenochtitlan',
  'tlatelolco',
  'calzada',
  'andes',
  'colegio',
  'biblioteca',
  'mancha',
  'tormes',
  'sevilla',
  'palacio',
  'emisora',
  'estudio',
  'archivo',
  'muelle',
  'cafe',
  'imprenta',
  'torre',
  'oficina',
  'san-felipe',
  'san-antonio',
];

/** The picture of each lesson of the gallery: something that the lesson talks about. */
const LESSON_PICTURES: Readonly<Record<string, string>> = {
  'z1.c1-meninas': 'pintor',
  'z1.c2-sorolla': 'playa',
  'z1.c3-jota': 'castanuelas',
  'z2.c4-picasso': 'triangulo',
  'z2.c5-gaudi': 'mosaico',
  'z2.c6-flamenco': 'guitarra',
  'z3.c7-greco': 'el-paisaje',
  'z3.c8-cantigas': 'el-laud',
  'z4.c9-goya': 'la-alegria',
  'z4.c11-frida': 'espejo',
  'z5.c10-musica': 'el-piano',
  'z6.c12-surrealismo': 'se-derrite',
  'z6.c13-guernica': 'en-blanco-y-negro',
  'z6.c14-musica-hoy': 'el-concierto',
  // Zone 7 has no word pictures: two pictures of earlier words that fit the lessons.
  'z7.c15-caprichos': 'el-misterio',
  'z7.c16-juramento': 'el-gobierno',
};

export const lessonPicture = (questId: string): string | null => {
  const name = LESSON_PICTURES[questId];
  return name ? `art/objects/${name}.webp` : null;
};

export const stopPicture = (place: string): string | null =>
  STOP_PLACES.includes(place) ? `art/book/stop-${place}.webp` : null;
