import { svg } from '../lib.mjs';
import { person } from './characters.mjs';
import { zone2Person } from './zone2-people.mjs';
import { zone3Person } from './zone3-people.mjs';
import { ZONE5_NAMES, zone5Person } from './zone5-people.mjs';
import { ZONE6_NAMES, zone6Person } from './zone6-people.mjs';
import { ZONE7_NAMES, zone7Person } from './zone7-people.mjs';

/** Head and shoulders for the dialogue panel. [centre x, centre y, size] in the scene sprite. */
const HEADS = {
  javi: [113, 72, 134],
  carmen: [116, 66, 134],
  tomas: [112, 80, 134],
  pilar: [114, 72, 134],
  paco: [115, 76, 134],
  ines: [122, 72, 134],
  lucia: [90, 74, 134],
  iker: [114, 72, 134],
  txuri: [168, 60, 104],
  maite: [114, 72, 134],
  andres: [117, 74, 142],
  elena: [116, 72, 134],
  martin: [116, 76, 142],
  raquel: [115, 72, 134],
  yusuf: [117, 76, 146],
  pedro: [116, 74, 138],
  leonor: [115, 74, 138],
  gonzalo: [114, 70, 134],
  sara: [113, 76, 142],
  aurora: [114, 66, 142],
  quijote: [108, 74, 150],
  sancho: [114, 140, 142],
  lazaro: [112, 128, 142],
  ciego: [116, 90, 146],
  poeta: [114, 72, 138],
  princesa: [114, 70, 142],
  marta: [114, 72, 138],
  leo: [114, 72, 142],
  sofia: [114, 76, 138],
  mateo: [114, 78, 138],
  valentina: [114, 74, 146],
  yolanda: [114, 72, 150],
  candela: [114, 70, 138],
  fermin: [116, 70, 146],
  pepa: [114, 72, 136],
  hale: [114, 60, 156],
  arguelles: [114, 70, 140],
  anselmo: [116, 70, 146],
};
/** The people of the zones have their own drawing functions. */
const ZONE2 = new Set(['iker', 'txuri', 'maite', 'andres', 'elena', 'martin']);
const ZONE3 = new Set(['raquel', 'yusuf', 'pedro', 'leonor', 'gonzalo', 'sara']);
const ZONE5 = new Set(ZONE5_NAMES);
const ZONE6 = new Set(ZONE6_NAMES);
const ZONE7 = new Set(ZONE7_NAMES);
const drawing = (name) => {
  if (ZONE2.has(name)) return zone2Person;
  if (ZONE3.has(name)) return zone3Person;
  if (ZONE6.has(name)) return zone6Person;
  if (ZONE7.has(name)) return zone7Person;
  return ZONE5.has(name) ? zone5Person : person;
};
const styleOf = (name) => {
  if (ZONE6.has(name)) return 'poster';
  return ZONE5.has(name) ? 'engraving-face' : 'figure';
};
const FACES = ['rest', 'talk-a', 'talk-o', 'happy', 'puzzled'];
const S = 88;

const frame = (name, face) => {
  const [cx, cy, size] = HEADS[name];
  const k = S / size;
  return svg(
    S,
    S,
    `<rect width="${S}" height="${S}" fill="#F3DDB0"/>` +
      `<circle cx="${S * 0.3}" cy="${S * 0.22}" r="${S * 0.62}" fill="#FFF1CF" opacity="0.7"/>` +
      `<g transform="scale(${k}) translate(${size / 2 - cx} ${size / 2 - cy})">${drawing(name)(name, face)}</g>`,
  );
};

export const portraitArt = Object.keys(HEADS).flatMap((name) =>
  FACES.map((face) => ({
    file: `art/portraits/${name}-${face}.webp`,
    width: S,
    height: S,
    scale: 2,
    style: styleOf(name),
    draw: () => frame(name, face),
  })),
);
