import { svg } from '../lib.mjs';
import { person } from './characters.mjs';

/** Head and shoulders for the dialogue panel. [centre x, centre y, size] in the scene sprite. */
const HEADS = {
  javi: [113, 72, 134],
  carmen: [116, 66, 134],
  tomas: [112, 80, 134],
  pilar: [114, 72, 134],
  paco: [115, 76, 134],
  ines: [122, 72, 134],
  lucia: [90, 74, 134],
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
      `<g transform="scale(${k}) translate(${size / 2 - cx} ${size / 2 - cy})">${person(name, face)}</g>`,
  );
};

export const portraitArt = Object.keys(HEADS).flatMap((name) =>
  FACES.map((face) => ({
    file: `art/portraits/${name}-${face}.webp`,
    width: S,
    height: S,
    scale: 2,
    style: 'figure',
    draw: () => frame(name, face),
  })),
);
